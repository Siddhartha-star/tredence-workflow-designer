import { useFlowState } from "@/hooks/useFlowState";
import { generateWorkflow } from "@/services/aiMock";
import {
  WorkflowNodeType,
  type NodePaletteItem,
  type WorkflowEdge,
  type WorkflowNode,
  type WorkflowNodeData,
} from "@/types/nodes";
import { applyDagreLayout } from "@/utils/dagreLayout";
import type { DragEvent } from "react";
import { useCallback, useState } from "react";
import type { Connection, XYPosition } from "reactflow";
import { useReactFlow } from "reactflow";

type NodeDataFor<T extends WorkflowNodeType> = Extract<WorkflowNodeData, { type: T }>;

const palette: NodePaletteItem[] = [
  {
    type: WorkflowNodeType.Start,
    title: "Start",
    subtitle: "Entry triggers",
    badge: "Trigger",
  },
  {
    type: WorkflowNodeType.Task,
    title: "Task",
    subtitle: "Manual steps",
    badge: "Task",
  },
  {
    type: WorkflowNodeType.Approval,
    title: "Approval",
    subtitle: "Decision gates",
    badge: "Review",
  },
  {
    type: WorkflowNodeType.Automation,
    title: "Automation",
    subtitle: "System actions",
    badge: "System",
  },
  {
    type: WorkflowNodeType.End,
    title: "End",
    subtitle: "Completion nodes",
    badge: "Complete",
  },
];

const handleDragStart = (event: DragEvent<HTMLButtonElement>, type: WorkflowNodeType) => {
  event.dataTransfer.setData("application/node-type", type);
  event.dataTransfer.effectAllowed = "move";
};

const mapGeneratedData = <T extends WorkflowNodeType>(
  type: T,
  data: Partial<WorkflowNodeData>
): Partial<NodeDataFor<T>> => {
  switch (type) {
    case WorkflowNodeType.Start:
      return {
        title: (data as NodeDataFor<typeof WorkflowNodeType.Start>).title ?? "AI Start",
        metadata: (data as NodeDataFor<typeof WorkflowNodeType.Start>).metadata ?? {},
      } as Partial<NodeDataFor<T>>;
    case WorkflowNodeType.Task:
      return {
        title: (data as NodeDataFor<typeof WorkflowNodeType.Task>).title ?? "AI Task",
        description: (data as NodeDataFor<typeof WorkflowNodeType.Task>).description ?? "",
        assignee: (data as NodeDataFor<typeof WorkflowNodeType.Task>).assignee ?? "",
        dueDate: (data as NodeDataFor<typeof WorkflowNodeType.Task>).dueDate ?? "",
        customFields: (data as NodeDataFor<typeof WorkflowNodeType.Task>).customFields ?? {},
      } as Partial<NodeDataFor<T>>;
    case WorkflowNodeType.Approval:
      return {
        title: (data as NodeDataFor<typeof WorkflowNodeType.Approval>).title ?? "AI Approval",
        approverRole:
          (data as NodeDataFor<typeof WorkflowNodeType.Approval>).approverRole ?? "Manager",
        autoApproveThreshold: (data as NodeDataFor<typeof WorkflowNodeType.Approval>).autoApproveThreshold,
      } as Partial<NodeDataFor<T>>;
    case WorkflowNodeType.Automation:
      return {
        title: (data as NodeDataFor<typeof WorkflowNodeType.Automation>).title ?? "AI Automation",
        actionId: (data as NodeDataFor<typeof WorkflowNodeType.Automation>).actionId ?? "",
        params: (data as NodeDataFor<typeof WorkflowNodeType.Automation>).params ?? {},
      } as Partial<NodeDataFor<T>>;
    case WorkflowNodeType.End:
      return {
        title: (data as NodeDataFor<typeof WorkflowNodeType.End>).title ?? "AI End",
        endMessage: (data as NodeDataFor<typeof WorkflowNodeType.End>).endMessage ?? "",
        summaryFlag: (data as NodeDataFor<typeof WorkflowNodeType.End>).summaryFlag ?? true,
      } as Partial<NodeDataFor<T>>;
    default:
      return {} as Partial<NodeDataFor<T>>;
  }
};

const Sidebar = () => {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const { addNode, addEdge, setNodes } = useFlowState();
  const reactFlow = useReactFlow();

  const handleGenerateAI = useCallback(async () => {
    if (!prompt.trim()) {
      setGenerationError("Please enter a prompt describing the workflow you want.");
      return;
    }

    setIsGenerating(true);
    setGenerationError(null);

    try {
      const generated = await generateWorkflow(prompt);
      const idMap = new Map<string, string>();

      generated.nodes.forEach((node, index) => {
        const position: XYPosition = { x: index * 220, y: index * 140 };
        const overrides = mapGeneratedData(node.type, node.data);
        const created = addNode(node.type, position, {
          overrides,
          id: node.id,
        });
        idMap.set(node.id, created.id);
      });

      generated.edges.forEach((edge) => {
        const sourceId = idMap.get(edge.source);
        const targetId = idMap.get(edge.target);
        if (!sourceId || !targetId) {
          return;
        }
        addEdge({
          source: sourceId,
          target: targetId,
        } as Connection);
      });

      setTimeout(() => {
        const currentNodes = reactFlow.getNodes() as WorkflowNode[];
        const currentEdges = reactFlow.getEdges() as WorkflowEdge[];
        const { nodes: laidOutNodes } = applyDagreLayout(currentNodes, currentEdges);
        setNodes(laidOutNodes);
        reactFlow.fitView({ padding: 0.2, duration: 500 });
      }, 0);

      setPrompt("");
    } catch (error) {
      console.error("AI generation failed", error);
      setGenerationError("Unable to generate workflow. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }, [addNode, addEdge, prompt, reactFlow, setNodes]);

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-base-200 p-4 transition-colors dark:border-slate-700">
      <section className="mb-4 flex flex-col gap-2 rounded border border-slate-300 bg-white p-3 dark:border-slate-700 dark:bg-gray-900">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">AI Workflow Builder</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Describe a process and let the assistant scaffold a workflow.
        </p>
        <input
          type="text"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="e.g. Onboard a new employee"
          className="rounded border border-slate-300 px-2 py-1 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 dark:border-slate-600 dark:bg-gray-800 dark:text-gray-100"
        />
        <button
          type="button"
          onClick={handleGenerateAI}
          disabled={isGenerating}
          className="rounded bg-purple-600 px-2 py-1 text-sm font-semibold text-white hover:bg-purple-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isGenerating ? "Generating..." : "Generate with AI"}
        </button>
        {generationError ? <p className="text-xs text-red-600">{generationError}</p> : null}
      </section>

      <header className="pb-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--text-muted)]">Node Library</h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Drag nodes into the canvas or click to reveal configuration details.
        </p>
      </header>
      <div className="space-y-3">
        {palette.map((item) => (
          <button
            key={item.type}
            type="button"
            draggable
            onDragStart={(event) => handleDragStart(event, item.type)}
            className="flex w-full cursor-grab flex-col rounded-lg border border-slate-200/60 bg-[var(--panel-solid-bg)] p-3 text-left shadow-sm transition hover:border-indigo-400 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700/60"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</span>
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-200">
                {item.badge}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.subtitle}</p>
          </button>
        ))}
      </div>
    </aside>
  );
};

export default Sidebar;
