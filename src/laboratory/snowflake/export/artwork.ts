import type { Geometry, GrowthConfig, GrowthFrame, ThemeName } from "../types";
import themes from "../rendering/themes.json";
import { boundingRadius } from "../engine/geometry";
import { ArtworkRenderer } from "../rendering/artwork";
import { camera } from "../rendering/camera";
function validateGeometry(g: Geometry) {
  if (!g.length) throw Error("Nothing to export — draw a stroke first.");
  for (const l of g) {
    if (
      !l.points.length ||
      !Number.isFinite(l.width) ||
      l.width <= 0 ||
      l.points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))
    )
      throw Error("Invalid artwork geometry.");
  }
}
const num = (v: number) => Number(v.toFixed(5)).toString();
export function svg(g: Geometry, theme: ThemeName) {
  validateGeometry(g);
  const radius = boundingRadius(g) / 0.94,
    ink = `rgb(${themes[theme].crystal_inner.join(",")})`,
    bg = `rgb(${themes[theme].background.join(",")})`;
  const shapes = g.map((l) =>
    l.points.length === 1
      ? `<circle cx="${num(l.points[0].x)}" cy="${num(l.points[0].y)}" r="${num(l.width / 2)}" fill="${ink}" stroke="none"/>`
      : `<polyline points="${l.points.map((p) => `${num(p.x)},${num(p.y)}`).join(" ")}" stroke-width="${num(l.width)}"/>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="${num(-radius)} ${num(-radius)} ${num(radius * 2)} ${num(radius * 2)}"><title>Snowflake artwork</title><rect x="${num(-radius)}" y="${num(-radius)}" width="${num(radius * 2)}" height="${num(radius * 2)}" fill="${bg}"/><g transform="scale(1,-1)" fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">${shapes.join("\n")}</g></svg>`;
}
export async function png(
  g: Geometry,
  theme: ThemeName,
  growth?: GrowthFrame,
  config?: GrowthConfig,
  size = 2048,
  vapor = false,
) {
  if (!Number.isInteger(size) || size < 128 || size > 4096)
    throw Error("Export size must be 128–4096 pixels.");
  if (!growth) validateGeometry(g);
  let radius = boundingRadius(g);
  if (growth) {
    let max = 0;
    const n = 2 * (growth.radius + 1) + 1,
      pad = growth.radius + 1;
    for (let i = 0; i < growth.frozen.length; i++)
      if (growth.frozen[i]) {
        const q = (i % n) - pad,
          r = Math.floor(i / n) - pad;
        max = Math.max(
          max,
          Math.hypot((Math.sqrt(3) / 2) * q, r + q / 2) / growth.radius,
        );
      }
    radius = Math.max(0.02, max + 1 / growth.radius);
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas export unavailable.");
  const c = camera(size, size, radius);
  c.zoom = 0.94 / 0.82;
  new ArtworkRenderer().render(ctx, c, theme, g, growth, config, vapor);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error("PNG encoding failed."))),
      "image/png",
    ),
  );
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
