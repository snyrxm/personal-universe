import type {
  Geometry,
  GrowthConfig,
  GrowthFrame,
  ThemeName,
  MirrorConfig,
} from "../types";
import themes from "./themes.json";
import { HexGrid } from "../engine/hexgrid";
import {
  clamp,
  TAU,
  ARM_AXIS,
  polar,
  boundingRadius,
} from "../engine/geometry";
import { toScreen, toWorld, scale, type Camera } from "./camera";
const rgb = (v: number[]) => `rgb(${v.join(",")})`;
export class ArtworkRenderer {
  private key = "";
  private paletteKey = "";
  private cellBackground = new Float32Array();
  private cellColors = new Uint8ClampedArray();
  private map = new Int32Array();
  private grid: HexGrid | undefined;
  render(
    ctx: CanvasRenderingContext2D,
    c: Camera,
    theme: ThemeName,
    geometry: Geometry,
    growth?: GrowthFrame,
    config?: GrowthConfig,
    vapor = false,
  ) {
    const t = themes[theme],
      origin = toScreen({ x: 0, y: 0 }, c),
      s = scale(c);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    const bg = ctx.createRadialGradient(
      origin.x,
      origin.y,
      0,
      origin.x,
      origin.y,
      s * 1.7,
    );
    bg.addColorStop(0, rgb(t.background));
    bg.addColorStop(1, rgb(t.background_edge));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    if (growth && config) {
      this.drawGrowth(ctx, c, theme, growth, config, vapor);
      return;
    }
    const gradient = ctx.createRadialGradient(
      origin.x,
      origin.y,
      0,
      origin.x,
      origin.y,
      Math.max(0.001, boundingRadius(geometry)) * s,
    );
    gradient.addColorStop(0, rgb(t.crystal_inner));
    gradient.addColorStop(1, rgb(t.crystal_outer));
    ctx.strokeStyle = gradient;
    ctx.fillStyle = gradient;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const l of geometry) {
      ctx.lineWidth = l.width * s;
      ctx.beginPath();
      l.points.forEach((p, i) => {
        const q = toScreen(p, c);
        if (!i) ctx.moveTo(q.x, q.y);
        else ctx.lineTo(q.x, q.y);
      });
      if (l.points.length === 1) {
        const p = toScreen(l.points[0], c);
        ctx.arc(p.x, p.y, Math.max(0.75, (l.width * s) / 2), 0, TAU);
        ctx.fill();
      } else ctx.stroke();
    }
  }
  private drawGrowth(
    ctx: CanvasRenderingContext2D,
    c: Camera,
    theme: ThemeName,
    f: GrowthFrame,
    cfg: GrowthConfig,
    vapor: boolean,
  ) {
    if (this.grid?.radius !== f.radius) {
      this.grid = new HexGrid(f.radius);
      this.key = "";
    }
    const g = this.grid,
      t = themes[theme];
    const key = JSON.stringify(c) + f.radius;
    if (key !== this.key) {
      this.key = key;
      this.map = new Int32Array(c.width * c.height).fill(-1);
      for (let y = 0; y < c.height; y++)
        for (let x = 0; x < c.width; x++) {
          const p = toWorld({ x: x + 0.5, y: y + 0.5 }, c),
            [q, r] = g.worldToAxial(p.x, p.y);
          if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= g.radius)
            this.map[y * c.width + x] = g.index(q, r);
        }
    }
    const paletteKey = `${theme}:${g.radius}`;
    if (this.paletteKey !== paletteKey) {
      this.paletteKey = paletteKey;
      this.cellBackground = new Float32Array(g.length * 3);
      this.cellColors = new Uint8ClampedArray(g.length * 3);
      for (const i of g.indices) {
        const [q, r] = g.axial(i),
          p = g.world(q, r),
          d = Math.min(1, Math.hypot(p.x, p.y) / 1.7) ** 1.6;
        for (let channel = 0; channel < 3; channel++)
          this.cellBackground[i * 3 + channel] =
            t.background[channel] +
            (t.background_edge[channel] - t.background[channel]) * d;
      }
    }
    const colors = this.cellColors;
    let latest = 1;
    for (const i of g.indices) latest = Math.max(latest, f.freezeStep[i]);
    for (const i of g.indices) {
      const frozen = !!f.frozen[i],
        age = f.freezeStep[i];
      const extra = frozen
        ? clamp((f.mass[i] - cfg.threshold) / 0.35, 0, 1)
        : 0;
      const coverage = frozen
        ? (0.66 + 0.34 * (1 - extra) ** 2) *
          (1 - 0.2 * (0.5 + 0.5 * Math.cos((TAU * age) / 90)))
        : vapor
          ? 0.22 * clamp(f.mass[i] / cfg.supersaturation, 0, 1.5)
          : 0;
      for (let channel = 0; channel < 3; channel++) {
        const base = this.cellBackground[i * 3 + channel];
        const target = frozen
          ? t.crystal_inner[channel] +
            ((t.crystal_outer[channel] - t.crystal_inner[channel]) * age) /
              latest
          : t.vapor[channel];
        colors[i * 3 + channel] = base + (target - base) * coverage;
      }
    }
    const img = ctx.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < this.map.length; i++) {
      const cell = this.map[i];
      if (cell < 0) continue;
      img.data[i * 4] = colors[cell * 3];
      img.data[i * 4 + 1] = colors[cell * 3 + 1];
      img.data[i * 4 + 2] = colors[cell * 3 + 2];
    }
    ctx.putImageData(img, 0, 0);
  }
  guides(ctx: CanvasRenderingContext2D, c: Camera, config: MirrorConfig) {
    const origin = toScreen({ x: 0, y: 0 }, c),
      r = Math.hypot(c.width, c.height);
    ctx.save();
    ctx.strokeStyle = "#6c94aa70";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 6]);
    for (let k = 0; k < config.symmetry; k++) {
      const p = polar(r, ARM_AXIS + (TAU * k) / config.symmetry);
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(origin.x + p.x, origin.y - p.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = "#a1c3c990";
    for (const a of [-1, 1]) {
      const p = polar(r, ARM_AXIS + (a * Math.PI) / config.symmetry);
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(origin.x + p.x, origin.y - p.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
