export type Mode = "draw" | "procedural" | "growth";
export type ThemeName = "Ice" | "Aurora" | "Monochrome" | "Crystal";

export interface SpecimenRequest {
  id: string;
  nonce: number;
  specimen: Specimen;
  note?: string;
}

export interface SnowflakeSimulatorProps {
  initialMode?: Mode;
  className?: string;
  showDiagnostics?: boolean;
  specimenRequest?: SpecimenRequest | null;
}

export interface Vec {
  readonly x: number;
  readonly y: number;
}
export interface Polyline {
  readonly points: readonly Vec[];
  readonly width: number;
}
export type Geometry = readonly Polyline[];
export interface MirrorConfig {
  symmetry: number;
  line_width: number;
  mirror: boolean;
  constrain: boolean;
  snap: boolean;
}
export interface ProceduralConfig {
  symmetry: number;
  depth: number;
  branch_sites: number;
  branch_length: number;
  branch_angle: number;
  branch_probability: number;
  length_decay: number;
  angle_variation: number;
  randomness: number;
  thickness: number;
  core_radius: number;
  arm_length: number;
  seed: number;
}
export interface GrowthConfig {
  supersaturation: number;
  attachment: number;
  diffusion: number;
  threshold: number;
  anisotropy: number;
  noise: number;
  symmetric_noise: boolean;
  steps_per_frame: number;
  grid_radius: number;
  seed: number;
}
export interface Configs {
  draw: MirrorConfig;
  procedural: ProceduralConfig;
  growth: GrowthConfig;
}
export interface GrowthFrame {
  step: number;
  radius: number;
  mass: Float64Array;
  frozen: Uint8Array;
  freezeStep: Int32Array;
  frozenCount: number;
  reachedBoundary: boolean;
  computeMs: number;
}
export type Specimen = {
  schemaVersion: 1;
  engine: "snowflake-browser-1";
  theme: ThemeName;
} & (
  | { mode: "procedural"; seed: number; parameters: ProceduralConfig }
  | { mode: "growth"; seed: number; parameters: GrowthConfig; steps: number }
);
