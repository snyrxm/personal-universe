import type { Geometry, Polyline, ProceduralConfig } from "../types";
import {
  ARM_AXIS,
  TAU,
  polar,
  rotate,
  reflect,
  mapLine,
  symmetry,
  clamp,
} from "./geometry";
import { validateConfig, WIDTH_UNIT, MAX_SEGMENTS } from "./config";
import { PythonRandom } from "./random";
interface Budget {
  remaining: number;
  truncated: boolean;
}
export function generate(config: ProceduralConfig) {
  const cfg = validateConfig("procedural", config),
    rng = new PythonRandom(cfg.seed),
    budget = { remaining: MAX_SEGMENTS, truncated: false };
  function branch(
    length: number,
    width: number,
    level: number,
    b: Budget,
  ): Polyline[] {
    const segments: Polyline[] = [
      {
        points: [
          { x: 0, y: 0 },
          { x: length, y: 0 },
        ],
        width,
      },
    ];
    b.remaining--;
    if (level >= cfg.depth || length < 0.006) return segments;
    const n = cfg.branch_sites;
    for (let i = 0; i < n; i++) {
      const spawn = rng.random(),
        pos = rng.uniform(),
        len = rng.uniform(),
        ang = rng.uniform();
      if (spawn >= cfg.branch_probability) continue;
      const share = Math.floor(b.remaining / (2 * (n - i)));
      if (share < 1) {
        b.truncated = true;
        continue;
      }
      const t = clamp(
        0.12 + (0.8 * (i + 0.5)) / n + (pos * cfg.randomness * 0.5 * 0.8) / n,
        0.12,
        0.92,
      );
      let ratio = level === 0 ? cfg.branch_length : cfg.length_decay;
      ratio *= 1 - 0.75 * t;
      ratio *= 1 + 0.4 * cfg.randomness * len;
      const childLength = length * ratio;
      if (childLength < 0.006) continue;
      const angle =
          ((cfg.branch_angle + cfg.angle_variation * ang) * Math.PI) / 180,
        cb = { remaining: share, truncated: false };
      const child = branch(
        childLength,
        Math.max(0.5 * WIDTH_UNIT, width * 0.72),
        level + 1,
        cb,
      );
      b.remaining -= 2 * child.length;
      b.truncated ||= cb.truncated;
      const placed = child.map((l) =>
        mapLine(l, (p) => {
          const q = rotate(p, angle);
          return { x: q.x + t * length, y: q.y };
        }),
      );
      segments.push(
        ...placed,
        ...placed.map((l) => mapLine(l, (p) => reflect(p, 0))),
      );
    }
    return segments;
  }
  const width = cfg.thickness * WIDTH_UNIT,
    baseArm = branch(cfg.arm_length, width, 0, budget).map((l) =>
      mapLine(l, (p) => rotate(p, ARM_AXIS)),
    );
  if (cfg.core_radius > 0)
    for (const [r, w] of [
      [cfg.core_radius, width],
      [cfg.core_radius * 0.55, width * 0.6],
    ])
      baseArm.push({
        points: [polar(r, ARM_AXIS), polar(r, ARM_AXIS + TAU / cfg.symmetry)],
        width: Math.max(0.5 * WIDTH_UNIT, w),
      });
  return {
    baseArm: baseArm as Geometry,
    geometry: symmetry(baseArm, cfg.symmetry),
    truncated: budget.truncated,
  };
}
