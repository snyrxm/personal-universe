import type { GrowthConfig, GrowthFrame } from "../types";
export type Request =
  | { id: number; type: "init"; config: GrowthConfig }
  | { id: number; type: "advance"; steps: number };
export type Response =
  | { id: number; type: "frame"; frame: GrowthFrame }
  | { id: number; type: "error"; message: string };
