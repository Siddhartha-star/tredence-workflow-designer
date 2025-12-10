import type { AutomationAction, SerializedWorkflow, SimulationStep } from "@/types/nodes";
import axios from "axios";

const http = axios.create({
  baseURL: "/",
  headers: {
    "Content-Type": "application/json",
  },
});

export const getAutomations = async (): Promise<AutomationAction[]> => {
  const response = await http.get<AutomationAction[]>("/automations");
  return response.data;
};

export const postSimulate = async (workflow: SerializedWorkflow): Promise<SimulationStep[]> => {
  const response = await http.post<SimulationStep[]>("/simulate", workflow);
  return response.data;
};
