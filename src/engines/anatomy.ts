import { Vector3 } from "three";
import {
  categories,
  children,
  neighbors,
  nodes,
  roots,
  type Topic,
} from "../core/data";

export const TAU = Math.PI * 2;

export function random(seed = 1729) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const sin = Math.sin,
  cos = Math.cos;

/**
 * Spatial 3D domain anchors arranged across distinct orbital lobes
 * rather than collapsing all domains into a single jellyfish outline.
 */
const DOMAIN_CONSTELLATION: readonly [number, number, number][] = [
  [-3.25, 2.05, 0.85], // Computer Science
  [3.45, 1.85, -0.55], // Mathematics and Statistics
  [3.05, -2.05, 1.05], // Programming and Tools
  [-2.75, -2.15, -0.65], // Competitive Programming
  [0.15, 0.15, 2.15], // Projects and Experimentation (front-center focal bridge)
];

export function domainHub(groupIndex: number): Vector3 {
  const coords = DOMAIN_CONSTELLATION[groupIndex] ?? [0, 0, 0];
  return new Vector3(coords[0], coords[1], coords[2]);
}

export function clusterCenter(groupIndex: number): Vector3 {
  // Asymmetric hero composition anchors particle clusters in the right field cleanly clear of left headline copy.
  const angle = groupIndex * (TAU / 5) + 0.45;
  const radius = groupIndex === 4 ? 1.1 : 2.25;
  return new Vector3(
    2.45 + cos(angle) * radius * 1.15,
    0.25 + sin(angle) * radius * 0.88,
    (groupIndex % 2 === 0 ? 0.65 : -0.65) + cos(groupIndex * 1.7) * 0.5,
  );
}

export function clusterSample(groupIndex: number, rand: () => number): Vector3 {
  const center = clusterCenter(groupIndex);
  const theta = rand() * TAU;
  const phi = Math.acos(2 * rand() - 1);
  const shell = Math.pow(rand(), 0.55);
  const r = 0.25 + shell * 1.65;
  // Soft organic swirl perturbation so neighboring clusters weave cleanly.
  const swirl = sin(theta * 2 + groupIndex) * 0.26;
  return new Vector3(
    center.x + r * sin(phi) * cos(theta) + swirl,
    center.y + r * cos(phi) * 0.86,
    center.z + r * sin(phi) * sin(theta),
  );
}

/** Four related, identity-preserving target formations for the homepage field. */
export function heroCenter(formation: number, groupIndex: number): Vector3 {
  if (formation === 0) return clusterCenter(groupIndex);
  if (formation === 1) {
    const t = groupIndex / 4;
    return new Vector3(0.15 + t * 5.4, -1.9 + t * 3.3 + sin(t * TAU) * .65, (groupIndex % 2 ? -1 : 1) * .65);
  }
  if (formation === 2) {
    const t = groupIndex * 1.31;
    return new Vector3(2.6 + cos(t) * (groupIndex % 2 ? 2.1 : 1.4), sin(t) * 1.8, sin(t * 1.8) * 1.35);
  }
  const t = groupIndex / 4;
  return new Vector3(1.15 + t * 5, sin(t * Math.PI) * 2.3 - .85, (t - .5) * 3.2);
}

export function heroSample(formation: number, groupIndex: number, rand: () => number): Vector3 {
  if (formation === 0) return clusterSample(groupIndex, rand);
  const center = heroCenter(formation, groupIndex);
  const a = rand() * TAU;
  const b = Math.acos(rand() * 2 - 1);
  const r = Math.pow(rand(), .54) * (formation === 3 ? 1.15 : 1.55);
  return center.add(new Vector3(
    cos(a) * sin(b) * r * (formation === 1 ? 1.5 : .85),
    cos(b) * r * (formation === 3 ? .55 : .85),
    sin(a) * sin(b) * r * (formation === 2 ? 1.6 : .8),
  ));
}

export function globalAnchor(n: Topic): Vector3 {
  const gIdx = Math.max(0, categories.indexOf(n.category));
  return domainHub(gIdx);
}

export function neighborhood(id: string | null) {
  if (!id) return roots;
  const focus = nodes.find((n) => n.id === id);
  if (!focus) return roots;
  return [focus, ...new Set([...children(id), ...neighbors(id)])].filter(Boolean);
}

/**
 * Deterministic spatial network layout:
 * - Global view positions all 5 domain hubs in balanced 3D constellation space.
 * - Topic view anchors the selected topic centrally, separates direct children
 *   into an inner ring and prerequisite/cross neighbors into an outer shell.
 */
export function anchors(id: string | null, separation = 1.25) {
  const visible = neighborhood(id),
    map = new Map<string, Vector3>(),
    rand = random(2026);

  if (!id) {
    visible.forEach((n) => {
      map.set(n.id, globalAnchor(n).multiplyScalar(separation * 0.86));
    });
    return map;
  }

  const childSet = new Set(children(id).map((c) => c.id));
  const innerNodes = visible.slice(1).filter((n) => childSet.has(n.id));
  const outerNodes = visible.slice(1).filter((n) => !childSet.has(n.id));

  map.set(visible[0].id, new Vector3(0, 0.2, 0.35));

  const placeRing = (ringNodes: Topic[], baseRadius: number, phaseOffset: number, zSpan: number) => {
    const count = ringNodes.length;
    if (!count) return;
    ringNodes.forEach((n, idx) => {
      const goldenAngle = phaseOffset + (idx / count) * TAU + (rand() - 0.5) * 0.16;
      const radialJitter = baseRadius * (0.9 + rand() * 0.24);
      const yElevation = sin(goldenAngle) * radialJitter * 0.82;
      const xSpread = cos(goldenAngle) * radialJitter * 1.12;
      const zDepth = (sin(idx * 2.17 + phaseOffset) * 0.5 + (rand() - 0.5) * 0.35) * zSpan;
      map.set(n.id, new Vector3(xSpread, yElevation, zDepth));
    });
  };

  const scaleFactor = Math.max(1, Math.sqrt(Math.max(1, visible.length - 1) / 8));
  placeRing(innerNodes, 2.75 * scaleFactor, 0.35, 1.35);
  placeRing(outerNodes, 4.15 * scaleFactor, 1.1, 1.75);

  // Relax overlaps in 3D and 2D viewport projection while keeping central focus anchored.
  const keys = visible.map((n) => n.id);
  const points = keys.map((k) => map.get(k)!);
  for (let pass = 0; pass < 52; pass++) {
    for (let i = 1; i < points.length; i++) {
      for (let j = 0; j < i; j++) {
        const delta = points[i].clone().sub(points[j]);
        const dist = delta.length();
        const clearance = 2.05;
        if (dist > 1e-4 && dist < clearance) {
          delta.normalize().multiplyScalar((clearance - dist) * 0.28);
          points[i].add(delta);
          if (j > 0) points[j].addScaledVector(delta, -1);
        }
        const dx = points[i].x - points[j].x,
          dy = points[i].y - points[j].y,
          xy = Math.hypot(dx, dy),
          xyClearance = 1.55;
        if (xy > 1e-4 && xy < xyClearance) {
          const push = ((xyClearance - xy) * 0.2) / xy;
          points[i].x += dx * push;
          points[i].y += dy * push;
          if (j > 0) {
            points[j].x -= dx * push;
            points[j].y -= dy * push;
          }
        }
      }
    }
  }

  points.forEach((p, idx) => {
    if (idx > 0) p.multiplyScalar(separation);
  });
  return map;
}

export function strand(
  a: Vector3,
  b: Vector3,
  t: number,
  phase: number,
  width: number,
) {
  const p = a.clone().lerp(b, t);
  const wave = sin(Math.PI * t);
  return p.add(
    new Vector3(
      wave * (0.18 * sin(phase) + width * cos(t * 4 + phase)),
      wave * (0.24 + 0.14 * cos(phase) + width * sin(t * 3 + phase)),
      wave * (0.18 * cos(phase) + width * sin(t * 5 + phase)),
    ),
  );
}
