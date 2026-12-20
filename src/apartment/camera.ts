import { useLayoutEffect, useRef, useState } from "react";

type View = "desktop" | "outside";
const stops = { desktop: 0, outside: 1 };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

// Coordinates on the 1672 × 941 room plane. The glass and its DOM share
// the same transform. Keep the landscape much farther away than the frame.
function project(stage: HTMLElement, position: number) {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  const room = Math.min(Math.max(w / 1672, h / 941), w / 1090, h / 860);
  const outside = Math.max(w / 246, h / 283);
  const travel = smooth(position);
  // Interpolate camera distance, aiming at the middle of the open window.
  const scale = 1 / mix(1 / room, 1 / outside, travel);
  const x = mix(836, 1515, travel);
  const y = mix(470, 160, travel);
  const tx = w / 2 - x * scale,
    ty = h / 2 - y * scale;
  const style = stage.style;
  style.setProperty(
    "--projection",
    `translate3d(${tx}px,${ty}px,0) scale(${scale})`,
  );
  // Extend only *outside* the photographed bounds on narrow/tall screens.
  const right = tx + 1672 * scale,
    bottom = ty + 941 * scale;
  const hole = `${tx}px ${ty}px,${right}px ${ty}px,${right}px ${bottom}px,${tx}px ${bottom}px,${tx}px ${ty}px`;
  style.setProperty(
    "--margin",
    `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${hole},0 0)`,
  );
  // At the sill the near plane leaves the frustum. Cull before rasterizing
  // a screen-sized texture at the full exit magnification.
  style.setProperty("--room-visibility", position === 1 ? "hidden" : "visible");
  style.setProperty(
    "--horizon",
    `translate(${(1 - travel) * 31}%,${(travel - 1) * 20}%) scale(${1 + 0.65 * (1 - travel)})`,
  );
  style.setProperty("--depth", String(1 - travel));
  style.setProperty(
    "--screen-unit",
    String(Math.min(2, Math.max(1, 0.88 / room))),
  );
}

export function useCamera() {
  const stage = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>("desktop");
  const [goal, go] = useState<View>("desktop");
  const moving = goal !== view;

  useLayoutEffect(() => {
    const scene = stage.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const from = stops[view],
      to = stops[goal];
    let frame = 0,
      position = from;
    function draw() {
      project(scene, position);
    }
    const start = performance.now();
    function advance(time: number) {
      const progress = reduce.matches
        ? 1
        : Math.min(1, Math.max(0, time - start) / 1680);
      position = mix(from, to, progress);
      draw();
      if (position !== to) frame = requestAnimationFrame(advance);
      else if (view !== goal) setView(goal);
    }
    advance(start);
    const resize = new ResizeObserver(draw);
    resize.observe(scene);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [view, goal]);

  return { stage, view, go, moving };
}
