import type { FixAction } from "@/services/aiMock";
import type { SerializedWorkflow } from "@/types/nodes";
import { useMemo } from "react";

interface ErrorAssistantProps {
  errors: string[];
  graph: SerializedWorkflow;
  fixes: FixAction[];
  onApplyFixes: () => void;
  onClose: () => void;
}

const ErrorAssistant = ({ errors, graph, fixes, onApplyFixes, onClose }: ErrorAssistantProps) => {
  const nodeSummary = useMemo(() => {
    const counts = graph.nodes.reduce<Record<string, number>>((acc, node) => {
      acc[node.data.type] = (acc[node.data.type] ?? 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts)
      .map(([type, count]) => `${count} ${type}`)
      .join(", ");
  }, [graph]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-96 rounded bg-white p-4 shadow-xl dark:bg-gray-900">
        <header className="mb-3">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">AI Error Assistant</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Here&rsquo;s what I think is wrong and how to fix it.
          </p>
        </header>
        <section className="space-y-2">
          <div className="rounded border border-red-200 bg-red-50 p-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/40 dark:text-red-200">
            <h3 className="font-semibold">Validation errors</h3>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
          <div className="rounded border border-gray-200 bg-gray-50 p-2 text-xs text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
            <strong>Graph snapshot:</strong> {nodeSummary || "No nodes detected"}
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Proposed fixes
            </h3>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-gray-700 dark:text-gray-200">
              {fixes.map((fix) => (
                <li key={fix.description}>{fix.description}</li>
              ))}
            </ul>
          </div>
        </section>
        <footer className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onApplyFixes}
            className="rounded bg-indigo-600 px-3 py-1 text-sm font-semibold text-white shadow hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            Fix Automatically
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-gray-300 px-3 py-1 text-sm font-medium text-gray-600 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-300 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Close
          </button>
        </footer>
      </div>
    </div>
  );
};

export default ErrorAssistant;

