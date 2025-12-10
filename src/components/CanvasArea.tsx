import { useFlowState } from "@/hooks/useFlowState";
import ApprovalNode from "@/nodes/ApprovalNode";
import AutomationNode from "@/nodes/AutomationNode";
import EndNode from "@/nodes/EndNode";
import StartNode from "@/nodes/StartNode";
import TaskNode from "@/nodes/TaskNode";
import { WorkflowNodeType } from "@/types/nodes";
import { applyDagreLayout } from "@/utils/dagreLayout";
import { useCallback, useEffect, useMemo, type DragEvent, type FC, type MouseEvent } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  applyEdgeChanges,
  applyNodeChanges,
  useReactFlow,
  type Connection,
  type EdgeChange,
  type NodeChange,
  type XYPosition,
} from "reactflow";
import "reactflow/dist/style.css";

const nodeTypes = {
  [WorkflowNodeType.Start]: StartNode,
  [WorkflowNodeType.Task]: TaskNode,
  [WorkflowNodeType.Approval]: ApprovalNode,
  [WorkflowNodeType.Automation]: AutomationNode,
  [WorkflowNodeType.End]: EndNode,
} as const;

const NODE_TYPE_SET = new Set<WorkflowNodeType>(Object.values(WorkflowNodeType));

const isWorkflowNodeType = (value: string): value is WorkflowNodeType => NODE_TYPE_SET.has(value as WorkflowNodeType);

const CanvasInner: FC = () => {
  const { screenToFlowPosition, fitView } = useReactFlow();
  const {
    nodes,
    edges,
    setNodes,
    setEdges,
    addEdge,
    addNode,
    setSelectedNode,
    invalidNodeIds,
    registerViewportActions,
    setInvalidNodes,
  } = useFlowState();

  useEffect(() => {
    registerViewportActions({ fitView });
    return () => {
      registerViewportActions(null);
    };
  }, [fitView, registerViewportActions]);

  const styledNodes = useMemo(
    () =>
      nodes.map((node) => {
        if (invalidNodeIds.has(node.id)) {
          const nextStyle = { ...(node.style ?? {}) };
          nextStyle.border = "2px solid #dc2626";
          nextStyle.borderRadius = "6px";
          return { ...node, style: nextStyle };
        }

        if (!node.style) {
          return node;
        }

        const { border, borderRadius, ...restStyle } = node.style;
        return { ...node, style: restStyle };
      }),
    [nodes, invalidNodeIds]
  );

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setNodes((current) => applyNodeChanges(changes, current));
    },
    [setNodes]
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      setEdges((current) => applyEdgeChanges(changes, current));
      setInvalidNodes([]);
    },
    [setEdges, setInvalidNodes]
  );

  const handleConnect = useCallback(
    (params: Connection) => {
      addEdge(params);
    },
    [addEdge]
  );

  const handleNodeClick = useCallback(
    (_: MouseEvent, node: { id: string }) => {
      setSelectedNode(node.id);
    },
    [setSelectedNode]
  );

  const handlePaneClick = useCallback(() => {
    setSelectedNode(null);
  }, [setSelectedNode]);

  const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const nodeType = event.dataTransfer.getData("application/node-type");
      if (!isWorkflowNodeType(nodeType)) {
        return;
      }

      const position: XYPosition = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      addNode(nodeType, position);
    },
    [addNode, screenToFlowPosition]
  );

  const handleAutoLayout = useCallback(() => {
    const { nodes: nextNodes } = applyDagreLayout(nodes, edges);
    setNodes(nextNodes);
    fitView({ padding: 0.3, duration: 400 });
  }, [nodes, edges, setNodes, fitView]);

  return (
    <div
      className="relative h-full w-full bg-[var(--canvas-bg)] [background-image:radial-gradient(circle_at_1px_1px,var(--grid-color)_1px,transparent_0)] [background-size:28px_28px]"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <button
        type="button"
        onClick={handleAutoLayout}
        className="absolute top-4 right-4 z-10 rounded bg-blue-600 px-3 py-1 text-sm font-medium text-white shadow hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
      >
        Auto Layout
      </button>
      <ReactFlow
        className="h-full w-full"
        nodes={styledNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={handleConnect}
        onNodeClick={handleNodeClick}
        onPaneClick={handlePaneClick}
        fitView
      >
        <Background variant={BackgroundVariant.Dots} gap={18} size={1} />
        <Controls showInteractive className="!bg-[var(--panel-solid-bg)]/80 !shadow-md" />
        <MiniMap
          className="bg-[var(--panel-solid-bg)]/80 backdrop-blur-sm"
          pannable
          zoomable
          nodeColor={(node) => {
            switch (node.type) {
              case WorkflowNodeType.Start:
                return "#16a34a";
              case WorkflowNodeType.End:
                return "#dc2626";
              case WorkflowNodeType.Automation:
                return "#9333ea";
              case WorkflowNodeType.Approval:
                return "#f59e0b";
              default:
                return "#2563eb";
            }
          }}
        />
      </ReactFlow>
    </div>
  );
};

const CanvasArea: FC = () => (
  <section className="flex h-full min-h-0 flex-1 overflow-hidden">
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  </section>
);

export default CanvasArea;
