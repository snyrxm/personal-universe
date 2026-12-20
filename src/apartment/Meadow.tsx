import { useEffect, useRef, useState } from "react";
import { createMorph } from "./morph";

const fields = ["computers", "ruins", "garden"];
const duration = 3600;
const hold = 8500;

export function Meadow({
  active,
  advance,
}: {
  active: boolean;
  advance: number;
}) {
  const [field, setField] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const previous = useRef(advance);
  const transitioning = useRef(false);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const surface = canvas.current!;
    const manual = previous.current !== advance;
    previous.current = advance;
    const finish = transitioning.current;
    transitioning.current = false;
    if (!active) return;
    const next = (field + 1) % fields.length;
    if (reduced || (finish && manual)) {
      if (manual) setField(next);
      return;
    }
    let frame = 0;
    let disposed = false;
    const incoming =
      surface.parentElement!.querySelectorAll<HTMLElement>(".field")[next];
    let morph: ReturnType<typeof createMorph>;
    async function begin() {
      const images = surface.parentElement!.querySelectorAll("img");
      const pair = [images[field], images[next]];
      try {
        await Promise.all(pair.map((image) => image.decode()));
        if (disposed) return;
        morph = createMorph(surface, pair, field, next);
      } catch {
        // A decode or GPU failure leaves the CSS transition available.
      }
      if (disposed) return;
      transitioning.current = true;
      incoming.style.zIndex = "1";
      incoming.style.transition = "opacity " + duration + "ms ease-in-out";
      incoming.style.opacity = "1";
      const start = performance.now();
      function draw(now: number) {
        const t = Math.min(1, (now - start) / duration);
        morph?.draw(t);
        if (t < 1) frame = requestAnimationFrame(draw);
        else {
          transitioning.current = false;
          setField(next);
        }
      }
      draw(start);
      surface.hidden = !morph;
    }
    const timeout = window.setTimeout(begin, manual ? 0 : hold);
    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
      surface.hidden = true;
      incoming.style.removeProperty("opacity");
      incoming.style.removeProperty("z-index");
      incoming.style.removeProperty("transition");
      morph?.dispose();
    };
  }, [active, advance, field, reduced]);

  return (
    <>
      {fields.map((name, index) => (
        <div
          key={name}
          className={index === field ? "field current" : "field"}
          style={{ backgroundImage: "url(/scenes/" + name + ".jpg)" }}
        >
          <img src={"/scenes/" + name + ".jpg"} alt="" draggable={false} />
        </div>
      ))}
      <canvas className="morph" hidden ref={canvas} />
    </>
  );
}
