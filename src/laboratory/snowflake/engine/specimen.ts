import type { Specimen } from "../types";
import { validateConfig, MAX_STEPS } from "./config";
export function parseSpecimen(text: string): Specimen {
  if (text.length > 20000) throw Error("Configuration is too large.");
  const v = JSON.parse(text);
  if (!v || v.schemaVersion !== 1 || v.engine !== "snowflake-browser-1")
    throw Error("Unsupported specimen version.");
  if (!["Ice", "Aurora", "Monochrome", "Crystal"].includes(v.theme))
    throw Error("Unknown artwork theme.");
  if (!["procedural", "growth"].includes(v.mode))
    throw Error("Only procedural and growth specimens can be imported.");
  const parameters = validateConfig(v.mode, v.parameters);
  if (v.seed !== parameters.seed)
    throw Error("Specimen seed does not match parameters.");
  if (
    v.mode === "growth" &&
    (!Number.isInteger(v.steps) || v.steps < 0 || v.steps > MAX_STEPS)
  )
    throw Error(`Growth steps must be 0–${MAX_STEPS}.`);
  return {
    schemaVersion: 1,
    engine: "snowflake-browser-1",
    mode: v.mode,
    seed: v.seed,
    theme: v.theme,
    parameters,
    ...(v.mode === "growth" ? { steps: v.steps } : {}),
  } as Specimen;
}
export const serializeSpecimen = (v: Specimen) =>
  JSON.stringify(parseSpecimen(JSON.stringify(v)), null, 2) + "\n";
