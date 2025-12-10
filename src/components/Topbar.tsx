import { useFlowState } from "@/hooks/useFlowState";
import { applyDagreLayout } from "@/utils/dagreLayout";
import { downloadWorkflow, readWorkflowFile } from "@/utils/workflowIo";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

type TopbarProps = {
  onOpenSimulation: () => void;
};

type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "twd:theme";

const getPreferredTheme = (): ThemeMode => {
  if (typeof window === "undefined") {
    return "light";
  }

  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === "light" || stored === "dark") {
    return stored;
  }

  const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  return mediaQuery.matches ? "dark" : "light";
};

const applyTheme = (mode: ThemeMode) => {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.classList.toggle("dark", mode === "dark");
  document.documentElement.style.setProperty("--app-theme", mode);

  if (typeof window !== "undefined") {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  }
};

const Topbar = ({ onOpenSimulation }: TopbarProps) => {
  const {
    serializeFlow,
    setNodes,
    setEdges,
    setInvalidNodes,
    fitToView,
  } = useFlowState();
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const initial = getPreferredTheme();
    applyTheme(initial);
    return initial;
  });
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleLabel = useMemo(() => (theme === "light" ? "Switch to dark mode" : "Switch to light mode"), [theme]);

  const handleToggleTheme = () => {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  };

  const handleExport = () => {
    const workflow = serializeFlow();
    downloadWorkflow(workflow, `tredence-workflow-${Date.now()}.json`);
  };

  const handleImportClick = () => {
    setImportError(null);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const [file] = event.target.files ?? [];
    if (!file) {
      return;
    }

    try {
      const imported = await readWorkflowFile(file);
      const { nodes: laidOutNodes } = applyDagreLayout(imported.nodes, imported.edges);
      setNodes(laidOutNodes);
      setEdges(imported.edges);
      setInvalidNodes([]);
      requestAnimationFrame(() => {
        fitToView({ padding: 0.2, duration: 400 });
      });
      setImportError(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to import workflow JSON file.";
      setImportError(message);
    } finally {
      event.target.value = "";
    }
  };

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-[var(--panel-bg)]/95 px-6 py-4 backdrop-blur transition-colors dark:border-slate-700">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">FlowForge</p>
          <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">Workflow Designer</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={toggleLabel}
            className="p-2 rounded bg-gray-200 text-gray-800 hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:bg-gray-700 dark:text-gray-100"
          >
            <span aria-hidden>{theme === "light" ? "🌙" : "🌞"}</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={handleImportClick}
            className="px-3 py-1 bg-slate-700 text-white rounded hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 dark:bg-slate-600 dark:hover:bg-slate-500"
          >
            Import JSON
          </button>
          <button
            type="button"
            onClick={onOpenSimulation}
            className="px-3 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            Test Workflow
          </button>
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        aria-label="Import workflow JSON"
        onChange={handleFileChange}
      />
      {importError ? (
        <div className="mx-auto mt-3 w-full max-w-7xl rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-800 dark:bg-red-900/50 dark:text-red-200">
          {importError}
        </div>
      ) : null}
    </header>
  );
};

export default Topbar;

