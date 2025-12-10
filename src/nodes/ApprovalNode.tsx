import type { ApprovalNodeData } from "@/types/nodes";
import { memo, type FC } from "react";
import { Handle, Position, type NodeProps } from "reactflow";

type ApprovalNodeProps = NodeProps<ApprovalNodeData>;

const ApprovalNode: FC<ApprovalNodeProps> = ({ data }) => {
  const description = data.description ?? "Capture decisions from approvers.";

  return (
    <div className="relative min-w-[200px] rounded-md border border-amber-300 bg-white p-3 text-sm shadow-sm dark:border-amber-400/40 dark:bg-gray-800">
      <Handle type="target" position={Position.Left} className="!h-3 !w-3 !bg-amber-500" />
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-200">
        <span aria-hidden>✔️</span>
        Approval
      </div>
      <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-gray-100">{data.title}</div>
      <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{description}</p>
      <p className="mt-2 text-[11px] text-amber-600 dark:text-amber-200">Role: {data.approverRole}</p>
      <Handle type="source" position={Position.Right} className="!h-3 !w-3 !bg-amber-500" />
    </div>
  );
};

export default memo(ApprovalNode);
