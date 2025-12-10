import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { FlowProvider } from "./hooks/useFlowState";
import "./index.css";

async function enableMocking() {
  if (typeof process === "undefined" || process.env.NODE_ENV !== "development") {
    return;
  }

  const { worker } = await import("./mock-api/msw");
  await worker.start({ onUnhandledRequest: "bypass" });
}

async function bootstrap() {
  await enableMocking();

  const rootElement = document.getElementById("root");

  if (!rootElement) {
    throw new Error("Failed to find the root element");
  }

  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <FlowProvider>
        <App />
      </FlowProvider>
    </React.StrictMode>
  );
}

bootstrap().catch((error) => {
  console.error("Failed to bootstrap application", error);
});
