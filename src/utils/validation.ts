import { WorkflowNodeType, type SerializedWorkflow } from "@/types/nodes";

export type ValidationSeverity = "info" | "warning" | "error";

export interface ValidationIssue {
  id: string;
  message: string;
  severity: ValidationSeverity;
}

export const validateWorkflow = (workflow: SerializedWorkflow): ValidationIssue[] => {
  const issues: ValidationIssue[] = [];
  const nodeTypes = workflow.nodes.map((node) => node.type);

  if (!nodeTypes.includes(WorkflowNodeType.Start)) {
    issues.push({
      id: "missing-start",
      message: "At least one start node is required.",
      severity: "error",
    });
  }

  if (!nodeTypes.includes(WorkflowNodeType.End)) {
    issues.push({
      id: "missing-end",
      message: "Workflows must contain an end node to complete execution.",
      severity: "error",
    });
  }

  if (workflow.edges.length === 0) {
    issues.push({
      id: "disconnected-graph",
      message: "Connect your nodes to define the execution order.",
      severity: "warning",
    });
  }

  return issues;
};


