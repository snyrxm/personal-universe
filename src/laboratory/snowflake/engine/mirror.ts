import type { Vec, Geometry, Polyline, MirrorConfig } from "../types";
import {
  defaults,
  validateConfig,
  WIDTH_UNIT,
  MAX_STROKES,
  MAX_STROKE_POINTS,
  MAX_TOTAL_POINTS,
  MAX_HISTORY,
} from "./config";
import {
  ARM_AXIS,
  TAU,
  rotate,
  polar,
  norm,
  roundEven,
  sectorIndex,
  distance,
  clamp,
  symmetry,
  lineDistance,
  reflect,
} from "./geometry";
export class MirrorDrawing {
  config: MirrorConfig;
  strokes: Geometry = [];
  private undoStack: Geometry[] = [];
  private redoStack: Geometry[] = [];
  private current: Vec[] | null = null;
  private rotation = 0;
  private cache: Geometry = [];
  private cacheKey = "";
  private revision = 0;
  constructor(config = defaults.draw) {
    this.config = validateConfig("draw", config);
  }
  setConfig(config: MirrorConfig) {
    this.cancel();
    this.config = validateConfig("draw", config);
  }
  constrainPoint(p: Vec, rotation = 0) {
    p = rotate(p, rotation);
    if (!(this.config.constrain || this.config.snap) || !norm(p)) return p;
    const half = Math.PI / this.config.symmetry,
      a = Math.atan2(p.y, p.x) - ARM_AXIS;
    let delta = a - roundEven(a / TAU) * TAU;
    if (this.config.constrain) delta = clamp(delta, -half, half);
    if (this.config.snap)
      for (const t of [0, -half, half])
        if (Math.abs(delta - t) <= half * 0.12) {
          delta = t;
          break;
        }
    return polar(norm(p), ARM_AXIS + delta);
  }
  begin(p: Vec) {
    if (
      this.strokes.length >= MAX_STROKES ||
      this.pointCount >= MAX_TOTAL_POINTS
    )
      throw Error(
        "Drawing storage limit reached. Clear or erase strokes to continue.",
      );
    this.rotation =
      this.config.constrain && norm(p)
        ? (-sectorIndex(Math.atan2(p.y, p.x), this.config.symmetry) * TAU) /
          this.config.symmetry
        : 0;
    this.current = [this.constrainPoint(p, this.rotation)];
  }
  extend(p: Vec) {
    if (!this.current) return;
    const q = this.constrainPoint(p, this.rotation);
    if (distance(q, this.current[this.current.length - 1]) >= 0.004) {
      if (
        this.current.length >= MAX_STROKE_POINTS ||
        this.pointCount + this.current.length >= MAX_TOTAL_POINTS
      )
        throw Error(
          "Stroke point limit reached. Finish this stroke to continue.",
        );
      this.current.push(q);
    }
  }
  end() {
    if (!this.current) return;
    const stroke = {
      points: this.current,
      width: this.config.line_width * WIDTH_UNIT,
    };
    this.current = null;
    this.push([...this.strokes, stroke]);
    return stroke;
  }
  cancel() {
    this.current = null;
  }
  private push(g: Geometry) {
    this.undoStack.push(this.strokes);
    while (
      this.undoStack.length > MAX_HISTORY ||
      this.undoStack.reduce(
        (n, g) => n + g.reduce((sum, l) => sum + l.points.length, 0),
        0,
      ) >
        MAX_TOTAL_POINTS * 4
    )
      this.undoStack.shift();
    this.redoStack = [];
    this.strokes = g;
    this.revision++;
  }
  get pointCount() {
    return this.strokes.reduce((n, l) => n + l.points.length, 0);
  }
  get canUndo() {
    return !!this.undoStack.length;
  }
  get canRedo() {
    return !!this.redoStack.length;
  }
  undo() {
    if (!this.canUndo) return false;
    this.cancel();
    this.redoStack.push(this.strokes);
    this.strokes = this.undoStack.pop()!;
    this.revision++;
    return true;
  }
  redo() {
    if (!this.canRedo) return false;
    this.cancel();
    this.undoStack.push(this.strokes);
    this.strokes = this.redoStack.pop()!;
    this.revision++;
    return true;
  }
  clear() {
    this.cancel();
    if (!this.strokes.length) return false;
    this.push([]);
    return true;
  }
  erase(p: Vec, radius: number) {
    const probes: Vec[] = [];
    for (let k = 0; k < this.config.symmetry; k++) {
      const q = rotate(p, (-TAU * k) / this.config.symmetry);
      probes.push(q);
      if (this.config.mirror) probes.push(reflect(q));
    }
    const keep = this.strokes.filter(
      (l) => !probes.some((q) => lineDistance(q, l) <= radius),
    );
    const removed = this.strokes.length - keep.length;
    if (removed) this.push(keep);
    return removed;
  }

  geometry(): Geometry {
    const key = `${this.revision}:${this.config.symmetry}:${this.config.mirror}`;
    if (key !== this.cacheKey) {
      this.cacheKey = key;
      this.cache = symmetry(
        this.strokes,
        this.config.symmetry,
        this.config.mirror,
      );
    }
    const current: Polyline | undefined = this.current
      ? { points: this.current, width: this.config.line_width * WIDTH_UNIT }
      : undefined;
    return current
      ? [
          ...this.cache,
          ...symmetry([current], this.config.symmetry, this.config.mirror),
        ]
      : this.cache;
  }
}
