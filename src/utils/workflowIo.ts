import type { SerializedWorkflow, WorkflowEdge, WorkflowNode } from "@/types/nodes";

export interface ImportedWorkflow {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

const ensurePosition = (value: unknown): value is { x: number; y: number } => {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { x: unknown }).x === "number" &&
    typeof (value as { y: unknown }).y === "number"
  );
};

const normalizeNodes = (rawNodes: unknown[]): WorkflowNode[] => {
  return rawNodes.map((item, index) => {
    if (typeof item !== "object" || item === null) {
      throw new Error(`Invalid node at index ${index}`);
    }
    const candidate = item as Partial<WorkflowNode>;
    if (typeof candidate.id !== "string" || typeof candidate.type !== "string" || typeof candidate.data !== "object") {
      throw new Error(`Invalid node shape at index ${index}`);
    }
    const position = ensurePosition(candidate.position) ? candidate.position : { x: 0, y: 0 };
    return {
      ...candidate,
      position,
    } as WorkflowNode;
  });
};

const normalizeEdges = (rawEdges: unknown[]): WorkflowEdge[] => {
  return rawEdges.map((item, index) => {
    if (typeof item !== "object" || item === null) {
      throw new Error(`Invalid edge at index ${index}`);
    }
    const candidate = item as Partial<WorkflowEdge>;
    if (typeof candidate.id !== "string" || typeof candidate.source !== "string" || typeof candidate.target !== "string") {
      throw new Error(`Invalid edge shape at index ${index}`);
    }
    return {
      type: "smoothstep",
      ...candidate,
    } as WorkflowEdge;
  });
};

export const downloadWorkflow = (workflow: SerializedWorkflow, filename: string) => {
  const json = JSON.stringify(workflow, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

const parseWorkflowObject = (value: unknown): ImportedWorkflow => {
  if (typeof value !== "object" || value === null) {
    throw new Error("Workflow JSON must be an object.");
  }

  const record = value as Record<string, unknown>;

  if (!Array.isArray(record.nodes) || !Array.isArray(record.edges)) {
    throw new Error("Workflow JSON must contain 'nodes' and 'edges' arrays.");
  }

  return {
    nodes: normalizeNodes(record.nodes),
    edges: normalizeEdges(record.edges),
  };
};

export const parseWorkflowJson = (json: string): ImportedWorkflow => {
  try {
    const parsed = JSON.parse(json) as unknown;
    return parseWorkflowObject(parsed);
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to parse workflow JSON: ${error.message}`);
    }
    throw new Error("Unknown error parsing workflow JSON.");
  }
};

export const readWorkflowFile = async (file: File): Promise<ImportedWorkflow> => {
  const text = await file.text();
  return parseWorkflowJson(text);
};

