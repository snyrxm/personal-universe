import { lazy } from "react";
export type { SnowflakeSimulatorProps, Mode, Specimen } from "./types";
// Use inside the host's Suspense boundary. No engine is imported until mounted.
export const SnowflakeSimulator = lazy(() => import("./SnowflakeSimulator"));
export default SnowflakeSimulator;
