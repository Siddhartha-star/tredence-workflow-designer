import type { TaskNodeData } from "@/types/nodes";
import { memo, type FC } from "react";
import { Handle, Position, type NodeProps } from "reactflow";

type TaskNodeProps = NodeProps<TaskNodeData>;

const TaskNode: FC<TaskNodeProps> = ({ data }) => {
  const description = data.description ?? "Assign manual work to stakeholders.";
  const fieldsCount = Object.keys(data.customFields).length;

  return (
    <div className="relative min-w-[200px] rounded-md border border-indigo-200 bg-white p-3 text-sm shadow-sm dark:border-indigo-400/40 dark:bg-gray-800">
      <Handle type="target" position={Position.Left} className="!h-3 !w-3 !bg-indigo-500" />
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-200">
        <span aria-hidden>📄</span>
        Task
      </div>
      <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-gray-100">{data.title}</div>
      <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">{description}</p>
      <div className="mt-2 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-300">
        <span>Assignee: {data.assignee || "Unassigned"}</span>
        <span>Fields: {fieldsCount}</span>
      </div>
      <Handle type="source" position={Position.Right} className="!h-3 !w-3 !bg-indigo-500" />
    </div>
  );
};

export default memo(TaskNode);
