import type { Vec, Geometry, Polyline } from "../types";
export const TAU = 2 * Math.PI,
  ARM_AXIS = Math.PI / 2;
export const polar = (r: number, a: number): Vec => ({
  x: r * Math.cos(a),
  y: r * Math.sin(a),
});
export const rotate = (p: Vec, a: number): Vec => ({
  x: p.x * Math.cos(a) - p.y * Math.sin(a),
  y: p.x * Math.sin(a) + p.y * Math.cos(a),
});
export const reflect = (p: Vec, a = ARM_AXIS): Vec => ({
  x: Math.cos(2 * a) * p.x + Math.sin(2 * a) * p.y,
  y: Math.sin(2 * a) * p.x - Math.cos(2 * a) * p.y,
});
export const norm = (p: Vec) => Math.hypot(p.x, p.y);
export const distance = (p: Vec, q: Vec) => Math.hypot(p.x - q.x, p.y - q.y);
export const clamp = (x: number, a: number, b: number) =>
  Math.min(b, Math.max(a, x));
export const mod = (x: number, n: number) => ((x % n) + n) % n;
export const normalizeAngle = (a: number) => mod(a + Math.PI, TAU) - Math.PI;
// Python round / IEEE remainder ties-to-even, including negative half-integers.
export function roundEven(x: number) {
  const f = Math.floor(x),
    d = x - f;
  return d === 0.5 ? (f % 2 === 0 ? f : f + 1) : Math.round(x);
}
export function validateOrder(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 64)
    throw Error("Symmetry order must be 1–64.");
  return n;
}
export const sectorIndex = (a: number, n: number) =>
  mod(roundEven(normalizeAngle(a - ARM_AXIS) / (TAU / validateOrder(n))), n);
export function foldPoint(p: Vec, n: number, mirror: boolean) {
  const step = TAU / validateOrder(n),
    d = normalizeAngle(Math.atan2(p.y, p.x) - ARM_AXIS),
    offset = d - roundEven(d / step) * step;
  return polar(norm(p), ARM_AXIS + (mirror ? -Math.abs(offset) : offset));
}
export const mapLine = (p: Polyline, f: (v: Vec) => Vec): Polyline => ({
  width: p.width,
  points: p.points.map(f),
});
export function symmetry(g: Geometry, n: number, mirror = false): Geometry {
  validateOrder(n);
  const base = mirror
    ? [...g, ...g.map((p) => mapLine(p, (v) => reflect(v)))]
    : g;
  return Array.from({ length: n }, (_, k) =>
    base.map((p) => mapLine(p, (v) => rotate(v, (TAU * k) / n))),
  ).flat();
}
export function segmentDistance(p: Vec, a: Vec, b: Vec) {
  const x = b.x - a.x,
    y = b.y - a.y,
    d = x * x + y * y,
    t = d ? clamp(((p.x - a.x) * x + (p.y - a.y) * y) / d, 0, 1) : 0;
  return distance(p, { x: a.x + t * x, y: a.y + t * y });
}
export function lineDistance(p: Vec, l: Polyline) {
  return l.points.length === 1
    ? distance(p, l.points[0])
    : Math.min(
        ...l.points.slice(1).map((b, i) => segmentDistance(p, l.points[i], b)),
      );
}
export function boundingRadius(g: Geometry) {
  let r = 0;
  for (const l of g)
    for (const p of l.points) r = Math.max(r, norm(p) + l.width / 2);
  return r;
}
