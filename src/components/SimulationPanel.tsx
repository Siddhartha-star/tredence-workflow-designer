import ErrorAssistant from "@/components/ErrorAssistant";
import { useFlowState } from "@/hooks/useFlowState";
import { suggestFixes, type FixAction, type FlowHelpers } from "@/services/aiMock";
import { postSimulate } from "@/services/api";
import {
  WorkflowNodeType,
  type SerializedWorkflow,
  type SimulationStep,
  type WorkflowEdge,
  type WorkflowNode,
} from "@/types/nodes";
import { applyDagreLayout } from "@/utils/dagreLayout";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type FC } from "react";

interface SimulationPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ValidationResult {
  valid: boolean;
  errors: string[];
  invalidNodeIds: string[];
}

interface CycleResult {
  hasCycle: boolean;
  nodeIds: string[];
}

const wait = (ms: number) => new Promise((resolve) => {
  const timeout = setTimeout(() => {
    clearTimeout(timeout);
    resolve(undefined);
  }, ms);
});

const SimulationPanel: FC<SimulationPanelProps> = ({ isOpen, onClose }) => {
  const {
    nodes,
    edges,
    addNode,
    addEdge,
    removeNode,
    setNodes,
    setEdges,
    updateNodeData,
    serializeFlow,
    highlightNode,
    clearHighlights,
    setInvalidNodes,
  } = useFlowState();
  const [timeline, setTimeline] = useState<SimulationStep[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [assistantState, setAssistantState] = useState<{
    errors: string[];
    graph: SerializedWorkflow;
    fixes: FixAction[];
  } | null>(null);
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    edgesRef.current = edges;
  }, [edges]);

  const nodeLookup = useMemo(() => {
    return new Map(nodes.map((node) => [node.id, node]));
  }, [nodes]);

  const resetState = useCallback(() => {
    setTimeline([]);
    setApiError(null);
    setAssistantState(null);
    clearHighlights();
    setInvalidNodes([]);
  }, [clearHighlights, setInvalidNodes]);

  useEffect(() => {
    if (!isOpen) {
      resetState();
    }
  }, [isOpen, resetState]);

  useEffect(() => {
    if (!isOpen || timeline.length === 0) {
      return;
    }

    let cancelled = false;

    const runAnimation = async () => {
      clearHighlights();
      for (const step of timeline) {
        if (cancelled) {
          break;
        }
        highlightNode(step.nodeId);
        await wait(700);
        if (cancelled) {
          break;
        }
        clearHighlights();
      }
    };

    void runAnimation();

    return () => {
      cancelled = true;
      clearHighlights();
    };
  }, [timeline, isOpen, highlightNode, clearHighlights]);

  const handleRunSimulation = useCallback(async () => {
    setApiError(null);
    setTimeline([]);

    const snapshot = serializeFlow();
    const validation = validateWorkflow(snapshot.nodes, snapshot.edges);
    setInvalidNodes(validation.invalidNodeIds);

    if (!validation.valid) {
      const fixes = await suggestFixes(validation.errors, snapshot);
      setAssistantState({ errors: validation.errors, graph: snapshot, fixes });
      return;
    }

    setIsRunning(true);
    try {
      const steps = await postSimulate(snapshot);
      setTimeline(steps);
      setInvalidNodes([]);
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Failed to run simulation");
      setTimeline([]);
    } finally {
      setIsRunning(false);
    }
  }, [serializeFlow, setInvalidNodes]);

  const handleApplyFixes = useCallback(
    async (fixes: FixAction[]) => {
      const helpers: FlowHelpers = {
        nodes: nodesRef.current,
        edges: edgesRef.current,
        addNode,
        addEdge,
        deleteNode: removeNode,
        updateNodeData,
        setNodes,
        setEdges,
      };

      setInvalidNodes([]);

      fixes.forEach((fix) => {
        helpers.nodes = nodesRef.current;
        helpers.edges = edgesRef.current;
        fix.apply(helpers);
      });

      await wait(0);

      setNodes((currentNodes) => {
        const { nodes: layoutNodes } = applyDagreLayout(currentNodes, edgesRef.current);
        return layoutNodes;
      });

      await wait(0);

      const snapshot = serializeFlow();
      const validation = validateWorkflow(snapshot.nodes, snapshot.edges);
      setInvalidNodes(validation.invalidNodeIds);

      if (!validation.valid) {
        const nextFixes = await suggestFixes(validation.errors, snapshot);
        setAssistantState({ errors: validation.errors, graph: snapshot, fixes: nextFixes });
        return;
      }

      setAssistantState(null);
      setApiError(null);
      setTimeline([]);
      setInvalidNodes([]);
    },
    [
      addEdge,
      addNode,
      removeNode,
      serializeFlow,
      setEdges,
      setNodes,
      setInvalidNodes,
      updateNodeData,
      suggestFixes,
    ]
  );

  if (!isOpen) {
    return null;
  }

  return (
    <Fragment>
      <div
        className="fixed inset-0 z-10 bg-black/30 backdrop-blur-sm"
        aria-hidden
        onClick={onClose}
      />
      <aside
        className="fixed top-0 right-0 z-20 flex h-full w-96 flex-col bg-white p-4 shadow-lg transition dark:bg-gray-900"
        role="dialog"
        aria-label="Workflow simulation panel"
      >
        <header className="flex items-center justify-between border-b border-gray-200 pb-3 dark:border-gray-700">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Workflow Simulation</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Validate and preview automated execution paths.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              resetState();
            }}
            className="rounded border border-gray-300 px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Close
          </button>
        </header>

        <main className="flex-1 overflow-y-auto py-4">
          <button
            type="button"
            onClick={handleRunSimulation}
            disabled={isRunning}
            className="px-3 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
          >
            {isRunning ? "Running..." : "Run Simulation"}
          </button>

          {apiError ? (
            <div className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/40 dark:text-red-200">
              {apiError}
            </div>
          ) : null}

          {timeline.length > 0 ? (
            <div className="mt-6 flex flex-col gap-3">
              {timeline.map((step) => (
                <div
                  key={`${step.nodeId}-${step.timestamp}`}
                  className="rounded border border-gray-200 bg-gray-50 p-3 shadow-sm dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {nodeLookup.get(step.nodeId)?.data.title ?? step.nodeId}
                    </span>
                    <span className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      {step.status}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{step.timestamp}</div>
                  <p className="mt-2 text-sm text-gray-700 dark:text-gray-200">{step.message}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-6 text-sm text-gray-500 dark:text-gray-400">
              Run the simulation to see step-by-step execution feedback.
            </p>
          )}
        </main>
      </aside>
      {assistantState ? (
        <ErrorAssistant
          errors={assistantState.errors}
          graph={assistantState.graph}
          fixes={assistantState.fixes}
          onApplyFixes={() => handleApplyFixes(assistantState.fixes)}
          onClose={() => setAssistantState(null)}
        />
      ) : null}
    </Fragment>
  );
};

const validateWorkflow = (nodes: WorkflowNode[], edges: WorkflowEdge[]): ValidationResult => {
  const errors: string[] = [];
  const invalidIds = new Set<string>();

  const startNodes = nodes.filter((node) => node.data.type === WorkflowNodeType.Start);
  if (startNodes.length !== 1) {
    errors.push("Workflow must contain exactly one start node.");
    if (startNodes.length > 1) {
      startNodes.slice(1).forEach((node) => invalidIds.add(node.id));
    }
  }

  const endNodes = nodes.filter((node) => node.data.type === WorkflowNodeType.End);
  if (endNodes.length === 0) {
    errors.push("Workflow must contain at least one end node.");
  }

  const incomingCount = new Map<string, number>();
  const outgoingCount = new Map<string, number>();

  nodes.forEach((node) => {
    incomingCount.set(node.id, 0);
    outgoingCount.set(node.id, 0);
  });

  edges.forEach((edge) => {
    if (incomingCount.has(edge.target)) {
      incomingCount.set(edge.target, (incomingCount.get(edge.target) ?? 0) + 1);
    }
    if (outgoingCount.has(edge.source)) {
      outgoingCount.set(edge.source, (outgoingCount.get(edge.source) ?? 0) + 1);
    }
  });

  nodes.forEach((node) => {
    if (node.data.type !== WorkflowNodeType.Start && (incomingCount.get(node.id) ?? 0) === 0) {
      errors.push(`Node "${node.data.title}" must have at least one incoming edge.`);
      invalidIds.add(node.id);
    }
    if (node.data.type === WorkflowNodeType.Start && (incomingCount.get(node.id) ?? 0) > 0) {
      errors.push(`Start node "${node.data.title}" cannot have incoming edges.`);
      invalidIds.add(node.id);
    }
  });

  const cycleResult = detectCycle(nodes, edges);
  if (cycleResult.hasCycle) {
    errors.push("Workflow contains cycles. Please resolve before simulation.");
    cycleResult.nodeIds.forEach((id) => invalidIds.add(id));
  }

  return {
    valid: errors.length === 0,
    errors,
    invalidNodeIds: Array.from(invalidIds),
  };
};

const detectCycle = (nodes: WorkflowNode[], edges: WorkflowEdge[]): CycleResult => {
  const adjacency = new Map<string, string[]>();
  nodes.forEach((node) => {
    adjacency.set(node.id, []);
  });
  edges.forEach((edge) => {
    adjacency.get(edge.source)?.push(edge.target);
  });

  const visited = new Set<string>();
  const stack = new Set<string>();
  const cycleNodes = new Set<string>();

  const dfs = (nodeId: string): boolean => {
    if (stack.has(nodeId)) {
      cycleNodes.add(nodeId);
      return true;
    }
    if (visited.has(nodeId)) {
      return false;
    }
    visited.add(nodeId);
    stack.add(nodeId);

    for (const neighbor of adjacency.get(nodeId) ?? []) {
      if (dfs(neighbor)) {
        cycleNodes.add(nodeId);
        return true;
      }
    }

    stack.delete(nodeId);
    return false;
  };

  nodes.forEach((node) => {
    if (!visited.has(node.id)) {
      dfs(node.id);
    }
  });

  return {
    hasCycle: cycleNodes.size > 0,
    nodeIds: Array.from(cycleNodes),
  };
};

export default SimulationPanel;


