import type { AutomationNodeData } from "@/types/nodes";
import { memo, type FC } from "react";
import { Handle, Position, type NodeProps } from "reactflow";

type AutomationNodeProps = NodeProps<AutomationNodeData>;

const AutomationNode: FC<AutomationNodeProps> = ({ data }) => {
  const description = data.description ?? "Execute automated system actions.";
  const paramsCount = Object.keys(data.params).length;

  return (
    <div className="relative min-w-[200px] rounded-md border border-purple-300 bg-white p-3 text-sm shadow-sm dark:border-purple-400/40 dark:bg-gray-800">
      <Handle type="target" position={Position.Left} className="!h-3 !w-3 !bg-purple-500" />
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-purple-600 dark:text-purple-200">
        <span aria-hidden>⚙️</span>
        Automation
      </div>
      <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-gray-100">{data.title}</div>
      <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{description}</p>
      <p className="mt-2 text-[11px] text-purple-500 dark:text-purple-200">
        Action: {data.actionId || "Unassigned"} • Params: {paramsCount}
      </p>
      <Handle type="source" position={Position.Right} className="!h-3 !w-3 !bg-purple-500" />
    </div>
  );
};

export default memo(AutomationNode);
