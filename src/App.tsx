import { useState } from "react";
import CanvasArea from "./components/CanvasArea";
import NodeConfigPanel from "./components/NodeConfigPanel";
import Sidebar from "./components/Sidebar";
import SimulationPanel from "./components/SimulationPanel";
import Topbar from "./components/Topbar";

const App = () => {
  const [isSimulationOpen, setIsSimulationOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--app-bg)] text-[var(--text-primary)] transition-colors">
      <Topbar onOpenSimulation={() => setIsSimulationOpen(true)} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex min-w-0 flex-1 overflow-hidden">
          <CanvasArea />
        </main>
        <NodeConfigPanel />
      </div>
      <SimulationPanel isOpen={isSimulationOpen} onClose={() => setIsSimulationOpen(false)} />
    </div>
  );
};

export default App;
