// cspell:ignore dagre
import type { WorkflowEdge, WorkflowNode } from "@/types/nodes";
import dagre from "dagre";
import { Position } from "reactflow";

export type DagreDirection = "LR" | "TB";

const NODE_WIDTH = 220;
const NODE_HEIGHT = 80;

export const applyDagreLayout = (
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
  direction: DagreDirection = "LR"
) => {
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({
    rankdir: direction,
    nodesep: 80,
    ranksep: 120,
    acyclicer: "greedy",
  });

  nodes.forEach((node) => {
    graph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  edges.forEach((edge) => {
    graph.setEdge(edge.source, edge.target);
  });

  dagre.layout(graph);

  const laidOutNodes = nodes.map((node) => {
    const position = graph.node(node.id);
    if (!position) {
      return node;
    }

    return {
      ...node,
      position: {
        x: position.x - NODE_WIDTH / 2,
        y: position.y - NODE_HEIGHT / 2,
      },
      targetPosition: Position.Left,
      sourcePosition: Position.Right,
    };
  });

  return {
    nodes: laidOutNodes,
    edges,
  };
};


