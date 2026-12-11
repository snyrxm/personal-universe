import type { GrowthConfig, GrowthFrame } from "../types";
import { validateConfig, MAX_STEPS } from "./config";
import { HexGrid } from "./hexgrid";
import { PythonRandom } from "./random";
export class ReiterGrowth {
  config: GrowthConfig;
  grid!: HexGrid;
  mass!: Float64Array;
  frozen!: Uint8Array;
  freezeStep!: Int32Array;
  private receptive!: Uint8Array;
  private free!: Float64Array;
  private next!: Float64Array;
  private noise!: Float64Array;
  private kinetics!: Float64Array;
  stepCount = 0;
  frozenCount = 1;
  reachedBoundary = false;
  constructor(config: GrowthConfig) {
    this.config = validateConfig("growth", config);
    this.build();
  }
  private build() {
    const c = this.config;
    this.grid = new HexGrid(c.grid_radius);
    const g = this.grid;
    this.noise = new Float64Array(g.length);
    if (c.noise) {
      const rng = new PythonRandom(c.seed);
      for (let i = 0; i < g.length; i++) this.noise[i] = rng.uniform();
      if (c.symmetric_noise) {
        this.noise = g.symmetrize(this.noise);
        let peak = 0;
        for (const i of g.indices)
          peak = Math.max(peak, Math.abs(this.noise[i]));
        if (peak) for (let i = 0; i < g.length; i++) this.noise[i] /= peak;
      }
    }
    this.kinetics = new Float64Array(g.length);
    this.updateKinetics();
    this.reset();
  }
  private updateKinetics() {
    const g = this.grid,
      c = this.config;
    for (const i of g.indices) {
      const [q, r] = g.axial(i),
        p = g.world(q, r),
        a = Math.atan2(p.y, p.x);
      const f =
        i === g.center ? 1 : 1 + c.anisotropy * Math.cos(6 * (a - Math.PI / 2));
      this.kinetics[i] = Math.max(0, f * (1 + c.noise * this.noise[i]));
    }
  }
  reset() {
    const g = this.grid,
      c = this.config;
    this.mass = new Float64Array(g.length).fill(c.supersaturation);
    this.mass[g.center] = Math.max(1, c.threshold);
    this.next = this.mass.slice();
    this.free = new Float64Array(g.length);
    this.frozen = new Uint8Array(g.length);
    this.frozen[g.center] = 1;
    this.freezeStep = new Int32Array(g.length).fill(-1);
    this.freezeStep[g.center] = 0;
    this.receptive = new Uint8Array(g.length);
    this.markReceptive(g.center);
    this.stepCount = 0;
    this.frozenCount = 1;
    this.reachedBoundary = false;
  }
  updateConfig(config: GrowthConfig) {
    const c = validateConfig("growth", config),
      old = this.config;
    this.config = c;
    if (
      c.grid_radius !== old.grid_radius ||
      c.seed !== old.seed ||
      c.noise !== old.noise ||
      c.symmetric_noise !== old.symmetric_noise
    ) {
      this.build();
      return true;
    }
    if (c.anisotropy !== old.anisotropy) this.updateKinetics();
    return false;
  }
  private markReceptive(i: number) {
    this.receptive[i] = 1;
    for (const d of this.grid.offsets) this.receptive[i + d] = 1;
  }
  step(n = 1) {
    if (!Number.isInteger(n) || n < 0 || n > MAX_STEPS)
      throw Error("Invalid step count.");
    let done = 0;
    while (done < n && !this.reachedBoundary && this.stepCount < MAX_STEPS) {
      this.once();
      done++;
    }
    return done;
  }
  private once() {
    const g = this.grid,
      c = this.config;
    for (let i = 0; i < g.length; i++)
      this.free[i] = this.receptive[i] ? 0 : this.mass[i];
    this.next.fill(c.supersaturation);
    const newly: number[] = [];
    for (const i of g.indices) {
      let sum = 0;
      for (const d of g.offsets) sum += this.free[i + d];
      const u = this.free[i] + 0.5 * c.diffusion * (sum / 6 - this.free[i]);
      const s = this.receptive[i]
        ? this.mass[i] + (c.attachment + u) * this.kinetics[i]
        : u;
      this.next[i] = s;
      if (s >= c.threshold && !this.frozen[i]) newly.push(i);
    }
    [this.mass, this.next] = [this.next, this.mass];
    this.stepCount++;
    for (const i of newly) {
      this.frozen[i] = 1;
      this.freezeStep[i] = this.stepCount;
      this.frozenCount++;
      this.markReceptive(i);
      if (g.distance[i] >= g.radius - 3) this.reachedBoundary = true;
    }
  }
  snapshot(computeMs = 0): GrowthFrame {
    return {
      step: this.stepCount,
      radius: this.grid.radius,
      mass: this.mass.slice(),
      frozen: this.frozen.slice(),
      freezeStep: this.freezeStep.slice(),
      frozenCount: this.frozenCount,
      reachedBoundary: this.reachedBoundary,
      computeMs,
    };
  }
}
