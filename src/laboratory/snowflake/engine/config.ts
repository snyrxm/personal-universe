import source from "./source-config.json";
import type { Configs, Mode } from "../types";
export const WIDTH_UNIT = 1 / 350,
  MAX_SEGMENTS = 2500,
  MAX_STROKES = 2000,
  MAX_STROKE_POINTS = 4000;
// Browser memory guard in addition to the original per-stroke limits.
export const MAX_TOTAL_POINTS = 25_000,
  MAX_HISTORY = 100,
  MAX_STEPS = 100_000;
export const defaults: Configs = {
  draw: { ...source.draw.defaults },
  procedural: { ...source.procedural.defaults },
  growth: { ...source.growth.defaults },
};
export const definitions = source;
export function validateConfig<M extends Mode>(
  mode: M,
  value: unknown,
): Configs[M] {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("Configuration must be an object.");
  const v = value as Record<string, unknown>,
    base = defaults[mode];
  for (const key of Object.keys(v))
    if (!Object.hasOwn(base, key)) throw Error(`Unknown parameter: ${key}`);
  for (const [key, def] of Object.entries(base))
    if (typeof v[key] !== typeof def)
      throw Error(`${key} must be ${typeof def}.`);
  for (const p of source[mode].params) {
    const n = v[p.name];
    if (
      typeof n !== "number" ||
      !Number.isFinite(n) ||
      n < p.minimum ||
      n > p.maximum ||
      (p.is_int && !Number.isInteger(n))
    )
      throw Error(
        `${p.label}: expected ${p.is_int ? "an integer" : "a number"} from ${p.minimum} to ${p.maximum}.`,
      );
  }
  if (mode !== "draw") {
    const seed = v.seed;
    if (
      typeof seed !== "number" ||
      !Number.isInteger(seed) ||
      seed < 0 ||
      seed > 0xffffffff
    )
      throw Error("Seed must be an integer from 0 to 4294967295.");
  }
  if (
    mode === "procedural" &&
    (!(
      typeof v.arm_length === "number" &&
      Number.isFinite(v.arm_length) &&
      v.arm_length >= 0.1 &&
      v.arm_length <= 2
    ) ||
      Number(v.core_radius) >= Number(v.arm_length))
  )
    throw Error("Arm length must be 0.1–2 and larger than the central plate.");
  if (mode === "growth" && Number(v.supersaturation) >= Number(v.threshold))
    throw Error("Supersaturation must be below the growth threshold.");
  return { ...v } as unknown as Configs[M];
}
