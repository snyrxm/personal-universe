import { useEffect, useRef } from "react";
import { DOMAIN_STYLES } from "../core/domains";

export type Settings = {
  particles: number;
  particleBrightness: number;
  filamentOpacity: number;
  separation: number;
  labels: number;
  density: number;
  brightness: number;
  contrast: number;
  edge: number;
  intensity: number;
  invert: boolean;
  color: boolean;
  parallax: boolean;
  ramp: string;
};

export function Ascii({
  settings,
  image,
  leaving,
  onStats,
}: {
  settings: Settings;
  image: HTMLImageElement | null;
  leaving: boolean;
  onStats: (s: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!;
    let frame = 0,
      dead = false;
    const pointer = { x: -1000, y: -1000, energy: 0 };
    let text = "",
      last = 0,
      total = 0,
      count = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const source = document.createElement("canvas");
    source.width = 900;
    source.height = 900;
    const s = source.getContext("2d")!;

    if (image) {
      source.width = image.width;
      source.height = image.height;
      s.drawImage(image, 0, 0);
    } else {
      s.fillStyle = "#000";
      s.fillRect(0, 0, 900, 900);
      for (let j = 0; j < 190; j++) {
        const t = (j / 190) * Math.PI * 2;
        s.beginPath();
        for (let i = 0; i <= 300; i++) {
          const u = (i / 300) * Math.PI * 2,
            r = 210 + 80 * Math.cos(3 * u + t);
          const x = 450 + r * Math.cos(u),
            y = 450 + r * Math.sin(u) * 0.8 + 65 * Math.sin(t + u * 2);
          i ? s.lineTo(x, y) : s.moveTo(x, y);
        }
        s.strokeStyle = `rgba(240,240,240,${0.06 + 0.1 * ((1 + Math.sin(t)) / 2)})`;
        s.lineWidth = 1;
        s.stroke();
      }
    }

    const sample = document.createElement("canvas");
    let vals: number[] = [],
      cols = 0,
      rows = 0,
      cw = 0,
      ch = 0,
      ox = 0,
      oy = 0;

    function resize() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio, 2);
      canvas.width = Math.max(1, w * dpr);
      canvas.height = Math.max(1, h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = settings.density;
      rows = Math.max(1, Math.round(((cols * source.height) / source.width) * 0.5));
      cw = Math.min((w * 0.88) / cols, (h * 0.88) / (rows * 2));
      ch = cw * 2;
      ox = (w - cols * cw) / 2;
      oy = (h - rows * ch) / 2;
      sample.width = cols;
      sample.height = rows;
      const c = sample.getContext("2d")!;
      c.drawImage(source, 0, 0, cols, rows);
      const d = c.getImageData(0, 0, cols, rows).data;
      vals = Array.from(
        { length: cols * rows },
        (_, i) => (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255,
      );
    }

    const obs = new ResizeObserver(resize);
    obs.observe(canvas);
    resize();

    function draw(t: number) {
      if (dead) return;
      frame = requestAnimationFrame(draw);
      if (document.hidden || t - last < 32) return;
      last = t;
      const start = performance.now();
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      ctx.font = `${ch}px "JetBrains Mono Variable", monospace`;
      ctx.textBaseline = "top";
      text = "";
      pointer.energy *= 0.94;

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          let v = vals[i];
          const gradient =
            Math.abs(v - (vals[i + 1] ?? v)) + Math.abs(v - (vals[i + cols] ?? v));
          v = Math.max(
            0,
            Math.min(
              1,
              (v - 0.5) * settings.contrast + 0.5 + settings.brightness + gradient * settings.edge,
            ),
          );
          if (settings.invert) v = 1 - v;
          const px = ox + x * cw,
            py = oy + y * ch,
            dist = Math.hypot(px - pointer.x, py - pointer.y),
            effect = reduced
              ? 0
              : Math.exp((-dist * dist) / 18000) * settings.intensity * pointer.energy;
          const char =
            settings.ramp[
              Math.min(
                settings.ramp.length - 1,
                Math.floor(Math.min(1, v + effect * 0.12) * (settings.ramp.length - 1)),
              )
            ];
          text += char;
          if (char === " ") continue;

          if (settings.color) {
            const dStyle =
              DOMAIN_STYLES[
                Math.floor(((x / Math.max(1, cols) + y / Math.max(1, rows)) * 0.5) * DOMAIN_STYLES.length) %
                  DOMAIN_STYLES.length
              ];
            const [r, g, b] = dStyle.rgb.map((c) => Math.round(c * 255));
            ctx.fillStyle = `rgba(${r},${g},${b},${0.36 + v * 0.64})`;
          } else {
            ctx.fillStyle = `rgba(245,245,245,${Math.min(1, 0.22 + v * 0.78 + effect * 0.3)})`;
          }

          const ripple = Math.sin(dist * 0.05 - t * 0.005) * effect * 3;
          const scatter = leaving ? Math.sin(i * 12.3) * 70 : 0;
          ctx.fillText(
            char,
            px + ripple + scatter + (settings.parallax ? effect * 2 : 0),
            py + ripple + scatter,
          );
        }
        text += "\n";
      }

      total += performance.now() - start;
      if (++count % 40 === 0) onStats(`${cols} × ${rows} / ${(total / count).toFixed(1)} ms draw`);
    }

    frame = requestAnimationFrame(draw);
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.energy = 1;
    };
    canvas.addEventListener("pointermove", move);

    const exportFn = (e: Event) => {
      const kind = (e as CustomEvent).detail;
      const a = document.createElement("a");
      a.download = `manas-ascii.${kind}`;
      if (kind === "png") {
        const out = document.createElement("canvas");
        out.width = canvas.width;
        out.height = canvas.height;
        const c = out.getContext("2d")!;
        c.fillStyle = "#000000";
        c.fillRect(0, 0, out.width, out.height);
        c.drawImage(canvas, 0, 0);
        a.href = out.toDataURL();
      } else {
        a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
      }
      a.click();
      if (kind !== "png") setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    window.addEventListener("ascii-export", exportFn);

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      obs.disconnect();
      canvas.removeEventListener("pointermove", move);
      window.removeEventListener("ascii-export", exportFn);
    };
  }, [settings, image, leaving]);

  return (
    <canvas
      className="ascii"
      ref={ref}
      aria-label="Interactive ASCII artwork converted locally from your image"
    />
  );
}
