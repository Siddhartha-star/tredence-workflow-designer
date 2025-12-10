import {
  WorkflowNodeType,
  type AutomationAction,
  type SerializedWorkflow,
  type SimulationStep,
  type WorkflowEdge,
  type WorkflowNode,
} from "@/types/nodes";
import { delay, http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";

const automationActions: AutomationAction[] = [
  {
    id: "send_email",
    label: "Send Email",
    params: ["to", "subject", "body"],
  },
  {
    id: "generate_doc",
    label: "Generate Document",
    params: ["template", "recipient"],
  },
  {
    id: "provision_account",
    label: "Provision SaaS Account",
    params: ["system", "username"],
  },
];

const describeNodeExecution = (node: WorkflowNode): string => {
  const { data } = node;
  switch (data.type) {
    case WorkflowNodeType.Start:
      return `Workflow started via "${data.title}".`;
    case WorkflowNodeType.Task:
      return `Task "${data.title}" assigned to ${data.assignee || "unassigned owner"}.`;
    case WorkflowNodeType.Approval:
      return `Approval routed to ${data.approverRole}.`;
    case WorkflowNodeType.Automation:
      return `Automation "${data.title}" triggered (${data.actionId || "no action selected"}).`;
    case WorkflowNodeType.End:
      return `Workflow finished with message: "${data.endMessage ?? "No summary"}".`;
  }
  const exhaustiveCheck: never = data;
  return `Node "${node.id}" executed.`;
};

const buildTopology = (nodes: WorkflowNode[], edges: WorkflowEdge[]) => {
  const indexMap = new Map(nodes.map((node, index) => [node.id, index]));
  const adjacency = new Map<string, string[]>();
  const indegree = new Map<string, number>();

  nodes.forEach((node) => {
    adjacency.set(node.id, []);
    indegree.set(node.id, 0);
  });

  edges.forEach((edge) => {
    if (!adjacency.has(edge.source) || !indegree.has(edge.target)) {
      return;
    }
    adjacency.get(edge.source)?.push(edge.target);
    indegree.set(edge.target, (indegree.get(edge.target) ?? 0) + 1);
  });

  const queue: string[] = nodes
    .filter((node) => (indegree.get(node.id) ?? 0) === 0)
    .sort((a, b) => (indexMap.get(a.id) ?? 0) - (indexMap.get(b.id) ?? 0))
    .map((node) => node.id);

  return { adjacency, indegree, queue, indexMap };
};

const simulateWorkflow = (workflow: SerializedWorkflow): SimulationStep[] => {
  const { adjacency, indegree, queue, indexMap } = buildTopology(workflow.nodes, workflow.edges);
  const nodeMap = new Map(workflow.nodes.map((node) => [node.id, node]));
  const steps: SimulationStep[] = [];
  const visited = new Set<string>();
  const baseTime = Date.now();

  const processNode = (nodeId: string, index: number) => {
    const node = nodeMap.get(nodeId);
    if (!node) {
      return;
    }
    const message = describeNodeExecution(node);
    steps.push({
      nodeId,
      status: "executed",
      message,
      timestamp: new Date(baseTime + index * 500).toISOString(),
    });
    visited.add(nodeId);
  };

  let counter = 0;
  while (queue.length > 0) {
    const currentId = queue.shift() as string;
    processNode(currentId, counter);
    counter += 1;

    const neighbors = adjacency.get(currentId) ?? [];
    neighbors.forEach((neighborId) => {
      const nextInDegree = (indegree.get(neighborId) ?? 0) - 1;
      indegree.set(neighborId, nextInDegree);
      if (nextInDegree === 0) {
        queue.push(neighborId);
        queue.sort((a, b) => (indexMap.get(a) ?? 0) - (indexMap.get(b) ?? 0));
      }
    });
  }

  workflow.nodes.forEach((node) => {
    if (visited.has(node.id)) {
      return;
    }
    steps.push({
      nodeId: node.id,
      status: "skipped",
      message: `Node "${node.data.title}" skipped due to unresolved dependencies.`,
      timestamp: new Date(baseTime + counter * 500).toISOString(),
    });
    counter += 1;
  });

  return steps;
};

const handlers = [
  http.get("/automations", async () => {
    await delay(150);
    return HttpResponse.json(automationActions, { status: 200 });
  }),
  http.post("/simulate", async ({ request }) => {
    const payload = (await request.json()) as SerializedWorkflow;
    const steps = simulateWorkflow(payload);
    await delay(250);
    return HttpResponse.json(steps, { status: 200 });
  }),
];

export const worker = setupWorker(...handlers);

export { handlers };

// Future: add more workflow automations, approval logic, error simulation
