import type { StartNodeData } from "@/types/nodes";
import { memo, type FC } from "react";
import { Handle, Position, type NodeProps } from "reactflow";

type StartNodeProps = NodeProps<StartNodeData>;

const StartNode: FC<StartNodeProps> = ({ data }) => {
  const metadataCount = Object.keys(data.metadata).length;
  const description = data.description ?? "Entry point for workflow execution.";

  return (
    <div className="relative min-w-[180px] rounded-md border border-emerald-300/70 bg-white p-3 text-sm shadow-sm dark:border-emerald-500/40 dark:bg-gray-800">
      <Handle type="target" position={Position.Left} className="!h-3 !w-3 !bg-emerald-500" />
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-200">
        <span aria-hidden>📌</span>
        Start
      </div>
      <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-gray-100">{data.title}</div>
      <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{description}</p>
      <p className="mt-2 text-[10px] uppercase tracking-wide text-emerald-500 dark:text-emerald-300">
        Metadata fields: {metadataCount}
      </p>
      <Handle type="source" position={Position.Right} className="!h-3 !w-3 !bg-emerald-500" />
    </div>
  );
};

export default memo(StartNode);


