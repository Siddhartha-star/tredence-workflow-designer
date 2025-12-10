import type { EndNodeData } from "@/types/nodes";
import { memo, type FC } from "react";
import { Handle, Position, type NodeProps } from "reactflow";

type EndNodeProps = NodeProps<EndNodeData>;

const EndNode: FC<EndNodeProps> = ({ data }) => {
  const description = data.description ?? "Mark the workflow as complete.";

  return (
    <div className="relative min-w-[180px] rounded-md border border-rose-300 bg-white p-3 text-sm shadow-sm dark:border-rose-400/40 dark:bg-gray-800">
      <Handle type="target" position={Position.Left} className="!h-3 !w-3 !bg-rose-500" />
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-rose-600 dark:text-rose-200">
        <span aria-hidden>🏁</span>
        End
      </div>
      <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-gray-100">{data.title}</div>
      <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{description}</p>
      {data.endMessage ? (
        <p className="mt-2 text-[11px] text-rose-500 dark:text-rose-200">Message: {data.endMessage}</p>
      ) : null}
      <p className="mt-1 text-[11px] text-rose-400 dark:text-rose-300">
        Summary flag: {data.summaryFlag ? "Enabled" : "Disabled"}
      </p>
      <Handle type="source" position={Position.Right} className="!h-3 !w-3 !bg-rose-500" />
    </div>
  );
};

export default memo(EndNode);
