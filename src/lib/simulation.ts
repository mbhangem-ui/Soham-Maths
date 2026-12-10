// Single shared simulation engine instance.

import { SimulationEngine } from "./orbital";

let engine: SimulationEngine | null = null;

export function getSimulation(): SimulationEngine {
  if (!engine) engine = new SimulationEngine();
  return engine;
}
