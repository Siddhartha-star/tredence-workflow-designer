import {
  WorkflowNodeType,
  type SerializedWorkflow,
  type WorkflowEdge,
  type WorkflowNode,
  type WorkflowNodeData,
} from "@/types/nodes";
import type { CSSProperties } from "react";
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
  type SetStateAction,
} from "react";
import { addEdge as addReactFlowEdge, type Connection, type FitViewOptions, type XYPosition } from "reactflow";

type DataFor<T extends WorkflowNodeType> = Extract<WorkflowNodeData, { type: T }>;

const createNodeId = (type: WorkflowNodeType): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${type}-${crypto.randomUUID()}`;
  }

  return `${type}-${Date.now()}-${Math.floor(Math.random() * 10_000)}`;
};

const baseNodeData = <T extends WorkflowNodeType>(type: T): DataFor<T> => {
  switch (type) {
    case WorkflowNodeType.Start:
      return {
        type,
        title: "Start Node",
        description: "Entry point for the workflow.",
        metadata: {},
      } as DataFor<T>;
    case WorkflowNodeType.Task:
      return {
        type,
        title: "Task Node",
        description: "Assign manual work to stakeholders.",
        assignee: "",
        dueDate: "",
        customFields: {},
      } as DataFor<T>;
    case WorkflowNodeType.Approval:
      return {
        type,
        title: "Approval Node",
        description: "Route decisions to approvers.",
        approverRole: "Manager",
        autoApproveThreshold: undefined,
      } as DataFor<T>;
    case WorkflowNodeType.Automation:
      return {
        type,
        title: "Automation Node",
        description: "Execute automated system actions.",
        actionId: "",
        params: {},
      } as DataFor<T>;
    case WorkflowNodeType.End:
      return {
        type,
        title: "End Node",
        description: "Mark the workflow as complete.",
        endMessage: "",
        summaryFlag: false,
      } as DataFor<T>;
    default:
      return ((() => {
        throw new Error(`Unhandled node type: ${type satisfies never}`);
      })() as never) as DataFor<T>;
  }
};

const createWorkflowNode = <T extends WorkflowNodeType>(
  type: T,
  position: XYPosition,
  overrides?: Partial<DataFor<T>>,
  explicitId?: string
): WorkflowNode => {
  const defaults = baseNodeData(type);
  const data = { ...defaults, ...overrides, type } as DataFor<T>;
  return {
    id: explicitId ?? createNodeId(type),
    type,
    position,
    data,
  };
};

const createInitialNodes = (): WorkflowNode[] => [
  createWorkflowNode(WorkflowNodeType.Start, { x: -200, y: 120 }, { title: "Process Kickoff" }),
  createWorkflowNode(WorkflowNodeType.Task, { x: 60, y: 80 }, {
    title: "Collect Documents",
    description: "Gather onboarding documentation",
    assignee: "HR Operations",
  }),
  createWorkflowNode(WorkflowNodeType.End, { x: 320, y: 140 }, { title: "Complete", endMessage: "HR package submitted" }),
];

const createInitialEdges = (): WorkflowEdge[] => [
  {
    id: "start->task-1",
    source: "start",
    target: "task-1",
    type: "smoothstep",
    data: { label: "Kickoff" },
  },
  {
    id: "task-1->end",
    source: "task-1",
    target: "end",
    type: "smoothstep",
    data: { label: "Complete" },
  },
];

interface AddNodeOptions<T extends WorkflowNodeType> {
  overrides?: Partial<DataFor<T>>;
  id?: string;
}

interface ViewportActions {
  fitView: (options?: FitViewOptions) => void;
}

const HIGHLIGHT_STYLE: Pick<CSSProperties, "borderColor" | "borderWidth" | "boxShadow" | "borderStyle"> = {
  borderColor: "#f97316",
  borderWidth: 3,
  borderStyle: "solid",
  boxShadow: "0 0 0 2px rgba(249, 115, 22, 0.35)",
};

const useProvideFlowState = () => {
  const [nodesState, setNodesState] = useState<WorkflowNode[]>(() => createInitialNodes());
  const [edgesState, setEdgesState] = useState<WorkflowEdge[]>(() => createInitialEdges());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [invalidNodeIdsState, setInvalidNodeIdsState] = useState<Set<string>>(() => new Set());
  const viewportActionsRef = useRef<ViewportActions | null>(null);

  const addEdge = useCallback(
    (connection: Connection) => {
      setEdgesState((current) => addReactFlowEdge({ ...connection, type: "smoothstep" }, current));
      setInvalidNodeIdsState(new Set());
    },
    [setEdgesState]
  );

  const addNode = useCallback(
    <T extends WorkflowNodeType>(
      type: T,
      position: XYPosition,
      options?: AddNodeOptions<T>
    ): WorkflowNode => {
      const node = createWorkflowNode(type, position, options?.overrides, options?.id);
      setNodesState((current) => [...current, node]);
      setSelectedNodeId(node.id);
      setInvalidNodeIdsState(new Set());
      return node;
    },
    [setNodesState, setSelectedNodeId]
  );

  const removeNode = useCallback(
    (nodeId: string) => {
      setNodesState((current) => current.filter((node) => node.id !== nodeId));
      setEdgesState((current) => current.filter((edge) => edge.source !== nodeId && edge.target !== nodeId));
      setSelectedNodeId((current) => (current === nodeId ? null : current));
      setInvalidNodeIdsState(new Set());
    },
    [setNodesState, setEdgesState, setSelectedNodeId]
  );

  const updateNodeData = useCallback(
    (nodeId: string, updater: (data: WorkflowNodeData) => WorkflowNodeData) => {
      setNodesState((current) =>
        current.map((node) => (node.id === nodeId ? { ...node, data: updater(node.data) } : node))
      );
      setInvalidNodeIdsState(new Set());
    },
    [setNodesState]
  );

  const setNodes = useCallback(
    (value: SetStateAction<WorkflowNode[]>) => {
      setNodesState(value);
    },
    [setNodesState]
  );

  const setEdges = useCallback(
    (value: SetStateAction<WorkflowEdge[]>) => {
      setEdgesState(value);
    },
    [setEdgesState]
  );

  const setSelectedNode = useCallback(
    (nodeId: string | null) => {
      setSelectedNodeId(nodeId);
    },
    [setSelectedNodeId]
  );

  const highlightNode = useCallback((nodeId: string) => {
    setNodesState((current) =>
      current.map((node) =>
        node.id === nodeId
          ? {
              ...node,
              style: {
                ...(node.style ?? {}),
                ...HIGHLIGHT_STYLE,
              },
            }
          : node
      )
    );
  }, []);

  const clearHighlights = useCallback(() => {
    setNodesState((current) =>
      current.map((node) => {
        if (!node.style) {
          return node;
        }
        const nextStyle = { ...node.style };
        delete nextStyle.borderColor;
        delete nextStyle.borderWidth;
        delete nextStyle.boxShadow;
        return {
          ...node,
          style: nextStyle,
        };
      })
    );
  }, []);

  const serializeFlow = useCallback((): SerializedWorkflow => {
    return {
      nodes: nodesState.map((node) => ({ ...node, data: { ...node.data } })),
      edges: edgesState.map((edge) => ({ ...edge })),
      version: "2025.12.0",
    };
  }, [nodesState, edgesState]);

  const setInvalidNodes = useCallback((ids: Iterable<string>) => {
    setInvalidNodeIdsState(new Set(ids));
  }, []);

  const registerViewportActions = useCallback((actions: ViewportActions | null) => {
    viewportActionsRef.current = actions;
  }, []);

  const fitToView = useCallback(
    (options?: FitViewOptions) => {
      viewportActionsRef.current?.fitView(options);
    },
    []
  );

  const reset = useCallback(() => {
    setNodesState(createInitialNodes());
    setEdgesState(createInitialEdges());
    setSelectedNodeId(null);
    setInvalidNodeIdsState(new Set());
  }, [setNodesState, setEdgesState, setSelectedNodeId]);

  return useMemo(
    () => ({
      nodes: nodesState,
      edges: edgesState,
      setNodes,
      setEdges,
      selectedNodeId,
      setSelectedNode,
      addEdge,
      addNode,
      removeNode,
      updateNodeData,
      serializeFlow,
      highlightNode,
      clearHighlights,
      invalidNodeIds: invalidNodeIdsState,
      setInvalidNodes,
      registerViewportActions,
      fitToView,
      reset,
    }),
    [
      nodesState,
      edgesState,
      setNodes,
      setEdges,
      selectedNodeId,
      setSelectedNode,
      addEdge,
      addNode,
      removeNode,
      updateNodeData,
      serializeFlow,
      highlightNode,
      clearHighlights,
      invalidNodeIdsState,
      setInvalidNodes,
      registerViewportActions,
      fitToView,
      reset,
    ]
  );
};

type FlowContextValue = ReturnType<typeof useProvideFlowState>;

const FlowContext = createContext<FlowContextValue | undefined>(undefined);

export const FlowProvider = ({ children }: PropsWithChildren) => {
  const value = useProvideFlowState();
  return createElement(FlowContext.Provider, { value }, children);
};

export const useFlowState = () => {
  const context = useContext(FlowContext);

  if (!context) {
    throw new Error("useFlowState must be used within a FlowProvider");
  }

  return context;
};

export type { AddNodeOptions };

