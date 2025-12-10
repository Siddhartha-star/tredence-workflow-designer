import {
  WorkflowNodeType,
  type SerializedWorkflow,
  type WorkflowEdge,
  type WorkflowNode,
  type WorkflowNodeData,
} from "@/types/nodes";
import type { SetStateAction } from "react";
import type { Connection, XYPosition } from "reactflow";

type NodeDataFor<T extends WorkflowNodeType> = Extract<WorkflowNodeData, { type: T }>;

export interface AIGeneratedNode<T extends WorkflowNodeType = WorkflowNodeType> {
  id: string;
  type: T;
  data: Partial<NodeDataFor<T>>;
}

export interface AIGeneratedEdge {
  id: string;
  source: string;
  target: string;
}

export interface AIGeneratedWorkflow {
  nodes: AIGeneratedNode[];
  edges: AIGeneratedEdge[];
}

export interface FlowHelpers {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  addNode: <T extends WorkflowNodeType>(
    type: T,
    position: XYPosition,
    options?: {
      overrides?: Partial<NodeDataFor<T>>;
      id?: string;
    }
  ) => WorkflowNode;
  deleteNode: (nodeId: string) => void;
  addEdge: (connection: Connection) => void;
  updateNodeData: (nodeId: string, updater: (data: WorkflowNodeData) => WorkflowNodeData) => void;
  setNodes: (value: SetStateAction<WorkflowNode[]>) => void;
  setEdges: (value: SetStateAction<WorkflowEdge[]>) => void;
}

export interface FixAction {
  description: string;
  apply: (helpers: FlowHelpers) => void;
}

const workflowPresets: Record<string, AIGeneratedWorkflow> = {
  onboarding: {
    nodes: [
      {
        id: "start_onboard",
        type: WorkflowNodeType.Start,
        data: { title: "New Hire Kickoff", metadata: { trigger: "HR submission" } },
      },
      {
        id: "task_collect_docs",
        type: WorkflowNodeType.Task,
        data: {
          title: "Collect Employee Documents",
          assignee: "HR Operations",
          description: "Request mandatory onboarding paperwork.",
        },
      },
      {
        id: "automation_it_access",
        type: WorkflowNodeType.Automation,
        data: {
          title: "Provision IT Access",
          actionId: "provision_account",
          params: { system: "SSO", username: "new.hire" },
        },
      },
      {
        id: "approval_manager",
        type: WorkflowNodeType.Approval,
        data: {
          title: "Manager Approval",
          approverRole: "Manager",
        },
      },
      {
        id: "end_onboard",
        type: WorkflowNodeType.End,
        data: { endMessage: "Onboarding Complete", summaryFlag: true },
      },
    ],
    edges: [
      { id: "e1", source: "start_onboard", target: "task_collect_docs" },
      { id: "e2", source: "task_collect_docs", target: "automation_it_access" },
      { id: "e3", source: "automation_it_access", target: "approval_manager" },
      { id: "e4", source: "approval_manager", target: "end_onboard" },
    ],
  },
  leave: {
    nodes: [
      {
        id: "start_leave",
        type: WorkflowNodeType.Start,
        data: { title: "Leave Request Initiated", metadata: { channel: "Self-service" } },
      },
      {
        id: "task_review_leave",
        type: WorkflowNodeType.Task,
        data: {
          title: "Validate Leave Balance",
          assignee: "Payroll",
        },
      },
      {
        id: "approval_hrbp",
        type: WorkflowNodeType.Approval,
        data: {
          title: "HRBP Approval",
          approverRole: "HRBP",
        },
      },
      {
        id: "automation_notify",
        type: WorkflowNodeType.Automation,
        data: {
          title: "Notify Manager",
          actionId: "send_email",
          params: { to: "manager@example.com", subject: "Leave Approval Pending" },
        },
      },
      {
        id: "end_leave",
        type: WorkflowNodeType.End,
        data: { endMessage: "Leave Processed", summaryFlag: true },
      },
    ],
    edges: [
      { id: "le1", source: "start_leave", target: "task_review_leave" },
      { id: "le2", source: "task_review_leave", target: "approval_hrbp" },
      { id: "le3", source: "approval_hrbp", target: "automation_notify" },
      { id: "le4", source: "automation_notify", target: "end_leave" },
    ],
  },
  exit: {
    nodes: [
      {
        id: "start_exit",
        type: WorkflowNodeType.Start,
        data: { title: "Exit Process Triggered", metadata: { trigger: "Resignation" } },
      },
      {
        id: "task_knowledge_transfer",
        type: WorkflowNodeType.Task,
        data: {
          title: "Knowledge Transfer",
          assignee: "Team Lead",
        },
      },
      {
        id: "approval_security",
        type: WorkflowNodeType.Approval,
        data: {
          title: "Security Clearance",
          approverRole: "Director",
        },
      },
      {
        id: "automation_disable_access",
        type: WorkflowNodeType.Automation,
        data: {
          title: "Disable Accounts",
          actionId: "provision_account",
          params: { system: "SSO", username: "departing.employee" },
        },
      },
      {
        id: "end_exit",
        type: WorkflowNodeType.End,
        data: { endMessage: "Exit Completed", summaryFlag: true },
      },
    ],
    edges: [
      { id: "ex1", source: "start_exit", target: "task_knowledge_transfer" },
      { id: "ex2", source: "task_knowledge_transfer", target: "approval_security" },
      { id: "ex3", source: "approval_security", target: "automation_disable_access" },
      { id: "ex4", source: "automation_disable_access", target: "end_exit" },
    ],
  },
};

const defaultWorkflow: AIGeneratedWorkflow = {
  nodes: [
    { id: "start_default", type: WorkflowNodeType.Start, data: { title: "Process Start" } },
    {
      id: "task_default",
      type: WorkflowNodeType.Task,
      data: { title: "Perform Task", assignee: "Owner" },
    },
    {
      id: "approval_default",
      type: WorkflowNodeType.Approval,
      data: { title: "Team Approval", approverRole: "Manager" },
    },
    {
      id: "end_default",
      type: WorkflowNodeType.End,
      data: { endMessage: "Process Complete", summaryFlag: true },
    },
  ],
  edges: [
    { id: "d1", source: "start_default", target: "task_default" },
    { id: "d2", source: "task_default", target: "approval_default" },
    { id: "d3", source: "approval_default", target: "end_default" },
  ],
};

export async function generateWorkflow(prompt: string): Promise<AIGeneratedWorkflow> {
  const normalized = prompt.toLowerCase();
  if (normalized.includes("onboard")) {
    return workflowPresets.onboarding;
  }
  if (normalized.includes("leave")) {
    return workflowPresets.leave;
  }
  if (normalized.includes("exit")) {
    return workflowPresets.exit;
  }
  return defaultWorkflow;
}

export async function suggestValues<T extends WorkflowNodeType>(
  nodeType: T,
  context: NodeDataFor<T>
): Promise<Partial<NodeDataFor<T>>> {
  switch (nodeType) {
    case WorkflowNodeType.Start: {
      const result: Partial<NodeDataFor<WorkflowNodeType.Start>> = {
        title: (context as NodeDataFor<WorkflowNodeType.Start>).title || "Launch Process",
        metadata: {
          ...((context as NodeDataFor<WorkflowNodeType.Start>).metadata ?? {}),
          trigger: "System event",
        },
      };
      return result as Partial<NodeDataFor<T>>;
    }
    case WorkflowNodeType.Task: {
      const result: Partial<NodeDataFor<WorkflowNodeType.Task>> = {
        title: (context as NodeDataFor<WorkflowNodeType.Task>).title || "Collect Employee Details",
        assignee: (context as NodeDataFor<WorkflowNodeType.Task>).assignee || "HR",
        dueDate: (context as NodeDataFor<WorkflowNodeType.Task>).dueDate || "2025-01-10",
        description:
          (context as NodeDataFor<WorkflowNodeType.Task>).description ||
          "Gather the required information from the employee.",
      };
      return result as Partial<NodeDataFor<T>>;
    }
    case WorkflowNodeType.Approval: {
      const result: Partial<NodeDataFor<WorkflowNodeType.Approval>> = {
        title: (context as NodeDataFor<WorkflowNodeType.Approval>).title || "Manager Approval",
        approverRole: (context as NodeDataFor<WorkflowNodeType.Approval>).approverRole || "Manager",
      };
      return result as Partial<NodeDataFor<T>>;
    }
    case WorkflowNodeType.Automation: {
      const automationContext = context as NodeDataFor<WorkflowNodeType.Automation>;
      const result: Partial<NodeDataFor<WorkflowNodeType.Automation>> = {
        title: automationContext.title || "Send Notification",
        actionId: automationContext.actionId || "send_email",
        params: {
          to: automationContext.params?.to ?? "hr@example.com",
          subject: automationContext.params?.subject ?? "Workflow Notification",
          body: automationContext.params?.body ?? "Automation executed automatically.",
        },
      };
      return result as Partial<NodeDataFor<T>>;
    }
    case WorkflowNodeType.End: {
      const result: Partial<NodeDataFor<WorkflowNodeType.End>> = {
        endMessage: (context as NodeDataFor<WorkflowNodeType.End>).endMessage || "Process Completed Successfully",
        summaryFlag: (context as NodeDataFor<WorkflowNodeType.End>).summaryFlag ?? true,
      };
      return result as Partial<NodeDataFor<T>>;
    }
    default:
      return {};
  }
}

export async function suggestFixes(
  errors: string[],
  graph: SerializedWorkflow
): Promise<FixAction[]> {
  const fixes: FixAction[] = [];
  const startNodes = graph.nodes.filter((node) => node.data.type === WorkflowNodeType.Start);
  const firstNonStart = graph.nodes.find((node) => node.data.type !== WorkflowNodeType.Start);

  if (errors.some((error) => error.includes("exactly one start node"))) {
    if (startNodes.length === 0) {
      fixes.push({
        description: "Add a Start node at the beginning of the workflow.",
        apply: ({ addNode, addEdge, nodes }) => {
          const position: XYPosition = { x: 0, y: -120 };
          const startNode = addNode(WorkflowNodeType.Start, position, {
            overrides: { title: "AI Generated Start", metadata: { trigger: "Manual" } },
            id: `start_${Date.now()}`,
          });
          if (nodes.length > 0) {
            const next = nodes.find((node) => node.data.type !== WorkflowNodeType.Start) ?? nodes[0];
            addEdge({ source: startNode.id, target: next.id } as Connection);
          }
        },
      });
    } else if (startNodes.length > 1) {
      const [, ...extra] = startNodes;
      fixes.push({
        description: "Remove duplicate Start nodes to keep only the first one.",
        apply: ({ deleteNode }) => {
          extra.forEach((node) => deleteNode(node.id));
        },
      });
      fixes.push({
        description: "Ensure the remaining Start node connects to the first task.",
        apply: ({ addEdge }) => {
          if (firstNonStart) {
            addEdge({ source: startNodes[0].id, target: firstNonStart.id } as Connection);
          }
        },
      });
    }
  }

  if (errors.some((error) => error.includes("at least one end node"))) {
    fixes.push({
      description: "Append an End node to close the workflow.",
      apply: ({ addNode, addEdge, nodes }) => {
        const position: XYPosition = { x: 400, y: nodes.length * 80 };
        const endNode = addNode(WorkflowNodeType.End, position, {
          overrides: { title: "AI Generated End", endMessage: "Workflow Completed", summaryFlag: true },
          id: `end_${Date.now()}`,
        });
        const candidate =
          [...nodes].reverse().find((node) => node.data.type !== WorkflowNodeType.End) ?? nodes[0];
        if (candidate) {
          addEdge({ source: candidate.id, target: endNode.id } as Connection);
        }
      },
    });
  }

  errors
    .filter((error) => error.includes("must have at least one incoming edge"))
    .forEach((error) => {
      const match = /"([^"]+)"/.exec(error);
      if (!match) {
        return;
      }
      const title = match[1];
      const targetNode = graph.nodes.find((node) => node.data.title === title);
      const startNode = graph.nodes.find((node) => node.data.type === WorkflowNodeType.Start);
      if (targetNode && startNode && targetNode.id !== startNode.id) {
        fixes.push({
          description: `Connect Start node to "${title}".`,
          apply: ({ addEdge }) => {
            addEdge({ source: startNode.id, target: targetNode.id } as Connection);
          },
        });
      }
    });

  if (errors.some((error) => error.includes("cannot have incoming edges"))) {
    const startNode = graph.nodes.find((node) => node.data.type === WorkflowNodeType.Start);
    if (startNode) {
      fixes.push({
        description: "Remove edges pointing into the Start node.",
        apply: ({ setEdges, edges }) => {
          const filtered = edges.filter((edge) => edge.target !== startNode.id);
          setEdges(filtered);
        },
      });
    }
  }

  if (errors.some((error) => error.includes("cycles"))) {
    fixes.push({
      description: "Break potential cycles by removing the last edge in the graph.",
      apply: ({ setEdges, edges }) => {
        if (edges.length <= 1) {
          return;
        }
        const trimmed = edges.slice(0, edges.length - 1);
        setEdges(trimmed);
      },
    });
  }

  if (fixes.length === 0) {
    fixes.push({
      description: "No automated fix available. Review the workflow manually.",
      apply: () => undefined,
    });
  }

  return fixes;
}
