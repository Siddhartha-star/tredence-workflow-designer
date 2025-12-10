import type { ComponentType } from "react";
import type { Edge, Node, NodeProps } from "reactflow";

export enum WorkflowNodeType {
  Start = "start",
  Task = "task",
  Approval = "approval",
  Automation = "automation",
  End = "end"
}

export type ApproverRole = "Manager" | "HRBP" | "Director";

interface WorkflowNodeBase {
  type: WorkflowNodeType;
  title: string;
  description?: string;
}

export interface StartNodeData extends WorkflowNodeBase {
  type: WorkflowNodeType.Start;
  metadata: Record<string, string>;
}

export interface TaskNodeData extends WorkflowNodeBase {
  type: WorkflowNodeType.Task;
  assignee?: string;
  dueDate?: string;
  customFields: Record<string, string>;
}

export interface ApprovalNodeData extends WorkflowNodeBase {
  type: WorkflowNodeType.Approval;
  approverRole: ApproverRole;
  autoApproveThreshold?: number;
}

export interface AutomationNodeData extends WorkflowNodeBase {
  type: WorkflowNodeType.Automation;
  actionId: string;
  params: Record<string, string>;
}

export interface EndNodeData extends WorkflowNodeBase {
  type: WorkflowNodeType.End;
  endMessage?: string;
  summaryFlag: boolean;
}

export type WorkflowNodeData =
  | StartNodeData
  | TaskNodeData
  | ApprovalNodeData
  | AutomationNodeData
  | EndNodeData;

export type WorkflowNode = Node<WorkflowNodeData>;

export interface AutomationAction {
  id: string;
  label: string;
  params: string[];
}

export interface SimulationStep {
  nodeId: string;
  status: "pending" | "executed" | "skipped";
  message: string;
  timestamp: string;
}

export interface WorkflowEdgeData {
  condition?: string;
  label?: string;
}

export type WorkflowEdge = Edge<WorkflowEdgeData>;

export interface NodePaletteItem {
  type: WorkflowNodeType;
  title: string;
  subtitle: string;
  badge?: string;
}

export interface SerializedWorkflow {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  version: string;
}

export interface SimulationRequestPayload {
  workflow: SerializedWorkflow;
  startingNodeId: string;
}

export interface SimulationResponsePayload {
  runId: string;
  status: "success" | "warning" | "failure";
  durationMs: number;
  logs: string[];
  validationIssues: string[];
}

export interface AutomationSuggestion {
  id: string;
  title: string;
  confidence: number;
  rationale: string;
}

export type WorkflowNodeComponent<Data extends WorkflowNodeData = WorkflowNodeData> = ComponentType<NodeProps<Data>>;

