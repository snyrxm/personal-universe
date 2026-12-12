import { roundEven } from "./geometry";
export const DIRECTIONS = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
] as const;
export const hexDistance = (q: number, r: number) =>
  (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
export function cubeRound(qf: number, rf: number) {
  const sf = -qf - rf;
  let q = roundEven(qf),
    r = roundEven(rf);
  const s = roundEven(sf),
    dq = Math.abs(q - qf),
    dr = Math.abs(r - rf),
    ds = Math.abs(s - sf);
  if (dq > dr && dq > ds) q = -r - s;
  else if (dr > ds) r = -q - s;
  return [q, r];
}
export class HexGrid {
  readonly pad: number;
  readonly n: number;
  readonly length: number;
  readonly inside: Uint8Array;
  readonly indices: Int32Array;
  readonly distance: Uint16Array;
  readonly offsets: number[];
  constructor(readonly radius: number) {
    if (!Number.isInteger(radius) || radius < 1 || radius > 280)
      throw Error("Invalid lattice radius.");
    this.pad = radius + 1;
    this.n = 2 * this.pad + 1;
    this.length = this.n * this.n;
    this.inside = new Uint8Array(this.length);
    this.distance = new Uint16Array(this.length);
    const ids: number[] = [];
    for (let i = 0; i < this.length; i++) {
      const [q, r] = this.axial(i),
        d = hexDistance(q, r);
      this.distance[i] = d;
      if (d <= radius) {
        this.inside[i] = 1;
        ids.push(i);
      }
    }
    this.indices = Int32Array.from(ids);
    this.offsets = DIRECTIONS.map(([q, r]) => r * this.n + q);
  }
  get center() {
    return this.pad * this.n + this.pad;
  }
  get size() {
    return 1 / this.radius / Math.sqrt(3);
  }
  axial(i: number) {
    return [(i % this.n) - this.pad, Math.floor(i / this.n) - this.pad];
  }
  index(q: number, r: number) {
    return (r + this.pad) * this.n + q + this.pad;
  }
  world(q: number, r: number) {
    return {
      x: this.size * 1.5 * q,
      y: this.size * Math.sqrt(3) * (r + q / 2),
    };
  }
  worldToAxial(x: number, y: number) {
    return cubeRound(
      ((2 / 3) * x) / this.size,
      (-x / 3 + (Math.sqrt(3) / 3) * y) / this.size,
    );
  }
  orbit(q: number, r: number) {
    const out: number[] = [];
    for (const mirrored of [false, true]) {
      let a = mirrored ? -q : q,
        b = mirrored ? q + r : r;
      for (let k = 0; k < 6; k++) {
        out.push(this.index(a, b));
        [a, b] = [-b, a + b];
      }
    }
    return out;
  }
  symmetrize(field: Float64Array) {
    const out = field.slice();
    for (const i of this.indices) {
      const [q, r] = this.axial(i);
      let sum = 0;
      for (const j of this.orbit(q, r)) sum += field[j];
      out[i] = sum / 12;
    }
    return out;
  }
}
