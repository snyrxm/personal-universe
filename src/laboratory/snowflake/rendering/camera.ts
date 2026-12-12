import type { Vec } from "../types";
import { clamp } from "../engine/geometry";
export interface Camera {
  width: number;
  height: number;
  zoom: number;
  panX: number;
  panY: number;
  fitRadius: number;
}
export const camera = (
  width: number,
  height: number,
  fitRadius = 1,
): Camera => ({ width, height, zoom: 1, panX: 0, panY: 0, fitRadius });
export const scale = (c: Camera) =>
  (0.41 * Math.min(c.width, c.height) * c.zoom) / c.fitRadius;
export const toScreen = (p: Vec, c: Camera): Vec => ({
  x: c.width / 2 + (p.x - c.panX) * scale(c),
  y: c.height / 2 - (p.y - c.panY) * scale(c),
});
export const toWorld = (p: Vec, c: Camera): Vec => ({
  x: c.panX + (p.x - c.width / 2) / scale(c),
  y: c.panY - (p.y - c.height / 2) / scale(c),
});
export function zoomAt(c: Camera, p: Vec, factor: number) {
  const before = toWorld(p, c),
    next = { ...c, zoom: clamp(c.zoom * factor, 0.25, 24) },
    after = toWorld(p, next);
  next.panX += before.x - after.x;
  next.panY += before.y - after.y;
  return next;
}
export const panBy = (c: Camera, dx: number, dy: number) => ({
  ...c,
  panX: c.panX - dx / scale(c),
  panY: c.panY + dy / scale(c),
});
