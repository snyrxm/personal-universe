import React, { useEffect, useMemo, useRef, useState } from "react";
import type {
  Configs,
  Geometry,
  GrowthFrame,
  Mode,
  SnowflakeSimulatorProps,
  Specimen,
  ThemeName,
  Vec,
} from "./types";
import {
  defaults,
  definitions,
  validateConfig,
  MAX_STEPS,
} from "./engine/config";
import { MirrorDrawing } from "./engine/mirror";
import { generate } from "./engine/procedural";
import { boundingRadius } from "./engine/geometry";
import { parseSpecimen, serializeSpecimen } from "./engine/specimen";
import { GrowthClient } from "./workers/client";
import { ArtworkRenderer } from "./rendering/artwork";
import {
  camera,
  panBy,
  scale,
  toWorld,
  zoomAt,
  type Camera,
} from "./rendering/camera";
import { download, png, svg } from "./export/artwork";
import { ParameterControl } from "./ParameterControl";
import "./simulator.css";
export type { SnowflakeSimulatorProps } from "./types";
const titles = {
  draw: "Mirror Drawing",
  procedural: "Procedural Generation",
  growth: "Crystal Growth",
};
export default function SnowflakeSimulator({
  initialMode = "draw",
  className = "",
}: SnowflakeSimulatorProps): React.JSX.Element {
  const [mode, setMode] = useState<Mode>(initialMode),
    [configs, setConfigs] = useState<Configs>(() => structuredClone(defaults));
  const [theme, setTheme] = useState<ThemeName>("Ice"),
    [preset, setPreset] = useState(""),
    [message, setMessage] = useState(""),
    [running, setRunning] = useState(false);
  const [frame, setFrame] = useState<GrowthFrame>(),
    [epoch, setEpoch] = useState(0),
    [replay, setReplay] = useState(0),
    [revision, setRevision] = useState(0);
  const [guides, setGuides] = useState(true),
    [vapor, setVapor] = useState(true),
    [tool, setTool] = useState<"draw" | "erase" | "pan">("draw"),
    [interact, setInteract] = useState(false),
    [exporting, setExporting] = useState(false);
  const [view, setView] = useState<Camera>(() => camera(640, 640)),
    [renderMs, setRenderMs] = useState(0);
  const [seedText, setSeedText] = useState(String(defaults.procedural.seed));
  const canvas = useRef<HTMLCanvasElement>(null),
    drawing = useRef(new MirrorDrawing()),
    renderer = useRef(new ArtworkRenderer()),
    worker = useRef<GrowthClient | null>(null);
  const gesture = useRef<{ id: number; point: Vec; pan: boolean } | null>(null),
    alive = useRef(true);
  const procedural = useMemo(
    () => generate(configs.procedural),
    [configs.procedural],
  );
  const geometry: Geometry = useMemo(
    () =>
      mode === "draw"
        ? drawing.current.geometry()
        : mode === "procedural"
          ? procedural.geometry
          : [],
    [mode, revision, procedural],
  );
  const config = configs[mode];
  const growthKey = JSON.stringify({ ...configs.growth, steps_per_frame: 0 });
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    drawing.current.setConfig(configs.draw);
    setRevision((v) => v + 1);
  }, [configs.draw]);
  useEffect(() => {
    setSeedText(
      String(mode === "growth" ? configs.growth.seed : configs.procedural.seed),
    );
  }, [mode, configs.growth.seed, configs.procedural.seed]);
  useEffect(() => {
    const el = canvas.current!;
    const resize = () => {
      const r = el.getBoundingClientRect(),
        dpr = Math.min(devicePixelRatio || 1, mode === "growth" ? 1.5 : 2);
      el.width = Math.max(1, Math.round(r.width * dpr));
      el.height = Math.max(1, Math.round(r.height * dpr));
      setView((v) => ({ ...v, width: el.width, height: el.height }));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    return () => observer.disconnect();
  }, [mode]);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const start = performance.now();
    renderer.current.render(
      ctx,
      view,
      theme,
      geometry,
      mode === "growth" ? frame : undefined,
      configs.growth,
      vapor,
    );
    if (mode === "draw" && guides)
      renderer.current.guides(ctx, view, configs.draw);
    setRenderMs(performance.now() - start);
  }, [
    geometry,
    frame,
    view,
    theme,
    mode,
    vapor,
    guides,
    configs.growth,
    configs.draw,
  ]);
  useEffect(() => {
    if (mode !== "growth") return;
    setFrame(undefined);
    setRunning(false);
    try {
      const client = new GrowthClient(
        configs.growth,
        (f) => setFrame(f),
        (m) => {
          setMessage(m);
          setRunning(false);
          setReplay(0);
        },
      );
      worker.current = client;
      return () => {
        client.dispose();
        if (worker.current === client) worker.current = null;
      };
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Growth worker unavailable.");
    }
  }, [mode, growthKey, epoch]);
  useEffect(() => {
    if (mode !== "growth" || !frame) return;
    if (frame.reachedBoundary || frame.step >= MAX_STEPS) {
      setRunning(false);
      setReplay(0);
      return;
    }
    if (replay && frame.step >= replay) {
      setReplay(0);
      return;
    }
    if (!(running || replay > frame.step)) return;
    const timer = setTimeout(() => {
      if (document.hidden) return;
      worker.current?.advance(
        replay
          ? Math.min(60, replay - frame.step)
          : configs.growth.steps_per_frame,
      );
    }, 40);
    return () => clearTimeout(timer);
  }, [mode, frame, running, replay, configs.growth.steps_per_frame]);
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) {
        setRunning(false);
        setReplay(0);
      }
    };
    document.addEventListener("visibilitychange", hidden);
    return () => document.removeEventListener("visibilitychange", hidden);
  }, []);
  function error(e: unknown) {
    setMessage(e instanceof Error ? e.message : "The operation failed.");
  }
  function update(changes: Record<string, unknown>) {
    try {
      const c = validateConfig(mode, { ...config, ...changes });
      if (
        Object.entries(changes).every(
          ([k, v]) => (config as unknown as Record<string, unknown>)[k] === v,
        )
      )
        return;
      setConfigs((v) => ({ ...v, [mode]: c }));
      setMessage(
        mode === "growth"
          ? Object.keys(changes).every((k) => k === "steps_per_frame")
            ? "Playback speed updated."
            : "Parameters changed. Growth restarted for reproducibility."
          : "",
      );
      setPreset("");
      setReplay(0);
    } catch (e) {
      error(e);
    }
  }
  function changeMode(m: Mode) {
    drawing.current.cancel();
    gesture.current = null;
    setMode(m);
    setRunning(false);
    setReplay(0);
    setMessage("");
    setPreset("");
    setView((v) => ({ ...v, zoom: 1, panX: 0, panY: 0, fitRadius: 1 }));
    setRevision((v) => v + 1);
  }
  function applyPreset(name: string) {
    const presets = definitions[mode].presets as Record<
      string,
      Record<string, unknown>
    >;
    if (!presets[name]) return;
    update(presets[name]);
    setPreset(name);
    if (mode === "growth") setEpoch((v) => v + 1);
  }
  function reset() {
    setRunning(false);
    setReplay(0);
    if (mode === "growth") setEpoch((v) => v + 1);
    else if (mode === "draw") {
      drawing.current.clear();
      setRevision((v) => v + 1);
    } else
      setConfigs((v) => ({ ...v, procedural: { ...defaults.procedural } }));
    setMessage("");
  }
  function fit() {
    let radius =
      mode === "procedural"
        ? boundingRadius(geometry)
        : mode === "draw"
          ? boundingRadius(geometry)
          : 1;
    setView((v) => ({
      ...v,
      zoom: 1,
      panX: 0,
      panY: 0,
      fitRadius: Math.max(0.1, radius || 1),
    }));
  }
  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * view.width) / r.width,
      y: ((e.clientY - r.top) * view.height) / r.height,
    };
  }
  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    if (
      gesture.current ||
      e.button > 1 ||
      (e.pointerType === "touch" && !interact)
    )
      return;
    e.preventDefault();
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e),
      pan = mode !== "draw" || tool === "pan" || e.button === 1 || e.shiftKey;
    gesture.current = { id: e.pointerId, point: p, pan };
    try {
      if (!pan) {
        if (tool === "erase")
          drawing.current.erase(toWorld(p, view), 12 / scale(view));
        else drawing.current.begin(toWorld(p, view));
        setRevision((v) => v + 1);
      }
    } catch (err) {
      error(err);
    }
  }
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    e.preventDefault();
    const p = point(e);
    if (g.pan) setView((v) => panBy(v, p.x - g.point.x, p.y - g.point.y));
    else
      try {
        if (tool === "erase")
          drawing.current.erase(toWorld(p, view), 12 / scale(view));
        else drawing.current.extend(toWorld(p, view));
        setRevision((v) => v + 1);
      } catch (err) {
        error(err);
      }
    g.point = p;
  }
  function finish(e: React.PointerEvent<HTMLCanvasElement>, cancel = false) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (cancel) drawing.current.cancel();
    else if (!g.pan && tool === "draw") drawing.current.end();
    gesture.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    setRevision((v) => v + 1);
  }
  function keyboard(e: React.KeyboardEvent) {
    if ((e.target as HTMLElement).matches("input,select,textarea,button"))
      return;
    if (
      mode === "draw" &&
      (e.metaKey || e.ctrlKey) &&
      e.key.toLowerCase() === "z"
    ) {
      e.preventDefault();
      e.stopPropagation();
      e.shiftKey ? drawing.current.redo() : drawing.current.undo();
      setRevision((v) => v + 1);
    } else if (
      e.target === canvas.current &&
      [
        "+",
        "-",
        "0",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        " ",
      ].includes(e.key)
    ) {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "0") fit();
      else if (e.key === " " && mode === "growth") {
        setReplay(0);
        setRunning((v) => !v);
      } else if (e.key === "+" || e.key === "-")
        setView((v) =>
          zoomAt(
            v,
            { x: v.width / 2, y: v.height / 2 },
            e.key === "+" ? 1.2 : 1 / 1.2,
          ),
        );
      else
        setView((v) =>
          panBy(
            v,
            e.key === "ArrowLeft" ? 30 : e.key === "ArrowRight" ? -30 : 0,
            e.key === "ArrowUp" ? 30 : e.key === "ArrowDown" ? -30 : 0,
          ),
        );
    }
  }
  function specimen(): Specimen {
    if (mode === "draw")
      throw Error("Specimens are available for procedural and growth modes.");
    if (mode === "growth" && !frame)
      throw Error("Wait for growth initialization.");
    return {
      schemaVersion: 1,
      engine: "snowflake-browser-1",
      mode,
      theme,
      seed: configs[mode].seed,
      parameters: configs[mode],
      ...(mode === "growth" ? { steps: frame!.step } : {}),
    } as Specimen;
  }
  async function importFile(file?: File) {
    if (!file) return;
    try {
      if (file.size > 20000) throw Error("Configuration is too large.");
      const s = parseSpecimen(await file.text());
      if (!alive.current) return;
      changeMode(s.mode);
      setTheme(s.theme);
      setConfigs((v) => ({ ...v, [s.mode]: s.parameters }));
      setReplay(s.mode === "growth" ? s.steps : 0);
      setEpoch((v) => v + 1);
      setMessage(
        s.mode === "growth" && s.steps
          ? "Replaying specimen in the worker…"
          : "Specimen loaded.",
      );
    } catch (e) {
      error(e);
    }
  }
  async function save(kind: "png" | "svg" | "json") {
    setExporting(true);
    setRunning(false);
    setReplay(0);
    try {
      const name =
        mode === "draw"
          ? `snowflake_draw_${Date.now()}`
          : `snowflake_${mode}_seed_${configs[mode].seed}${mode === "growth" ? `_step_${frame?.step ?? 0}` : ""}`;
      if (kind === "json")
        download(
          new Blob([serializeSpecimen(specimen())], {
            type: "application/json",
          }),
          name + ".json",
        );
      else if (kind === "svg") {
        if (mode === "growth") throw Error("Growth supports PNG only.");
        download(
          new Blob([svg(geometry, theme)], { type: "image/svg+xml" }),
          name + ".svg",
        );
      } else {
        if (mode === "growth" && !frame)
          throw Error("Wait for growth initialization.");
        const blob = await png(
          geometry,
          theme,
          mode === "growth" ? frame : undefined,
          configs.growth,
          2048,
          vapor,
        );
        download(blob, name + ".png");
      }
      setMessage("Artwork saved.");
    } catch (e) {
      error(e);
    } finally {
      if (alive.current) setExporting(false);
    }
  }
  return (
    <section
      className={`snowflake-simulator ${className}`}
      aria-label="Snowflake simulator"
      onKeyDown={keyboard}
    >
      <div className="sf-toolbar">
        <div role="group" aria-label="Simulation mode">
          {(Object.keys(titles) as Mode[]).map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => changeMode(m)}
            >
              {titles[m]}
            </button>
          ))}
        </div>
        <span>
          LOCAL COMPUTATION /{" "}
          {mode === "growth" ? "HEXAGONAL LATTICE" : "VECTOR GEOMETRY"}
        </span>
      </div>
      <div className="sf-workspace">
        <div className="sf-field">
          <canvas
            ref={canvas}
            tabIndex={0}
            aria-label={`${titles[mode]} canvas. Use controls or focus here for camera shortcuts.`}
            style={{ touchAction: interact ? "none" : "pan-y" }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={(e) => finish(e)}
            onPointerCancel={(e) => finish(e, true)}
            onLostPointerCapture={(e) => finish(e, true)}
          />
          <div className="sf-camera">
            <button
              onClick={() =>
                setView((v) =>
                  zoomAt(v, { x: v.width / 2, y: v.height / 2 }, 1.25),
                )
              }
              aria-label="Zoom in"
            >
              +
            </button>
            <button
              onClick={() =>
                setView((v) =>
                  zoomAt(v, { x: v.width / 2, y: v.height / 2 }, 0.8),
                )
              }
              aria-label="Zoom out"
            >
              −
            </button>
            <button onClick={fit}>Fit artwork</button>
            <button
              onClick={() =>
                setView((v) => ({
                  ...v,
                  zoom: 1,
                  panX: 0,
                  panY: 0,
                  fitRadius: 1,
                }))
              }
            >
              Reset camera
            </button>
          </div>
          <label className="sf-touch">
            <input
              type="checkbox"
              checked={interact}
              onChange={(e) => setInteract(e.target.checked)}
            />{" "}
            Enable touch drawing / pan
          </label>
          <output className="sf-readout">
            {mode === "growth"
              ? `${frame?.step ?? 0} steps · ${frame?.frozenCount ?? 0} frozen cells${frame?.reachedBoundary ? " · Boundary reached" : ""}${frame?.step === MAX_STEPS ? " · Step limit reached" : ""}`
              : `${geometry.length.toLocaleString()} strokes / segments${mode === "procedural" && procedural.truncated ? " · Segment budget reached" : ""}`}
            <br />
            {renderMs.toFixed(1)} ms render
            {mode === "growth" && frame
              ? ` · ${frame.computeMs.toFixed(1)} ms worker batch`
              : ""}
          </output>
        </div>
        <aside className="sf-controls" aria-label="Simulation controls">
          <label>
            Preset
            <select
              aria-label="Preset"
              value={preset}
              onChange={(e) => applyPreset(e.target.value)}
            >
              <option value="">Custom / defaults</option>
              {Object.keys(definitions[mode].presets).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Artwork theme
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeName)}
            >
              {(["Ice", "Aurora", "Monochrome", "Crystal"] as const).map(
                (t) => (
                  <option key={t}>{t}</option>
                ),
              )}
            </select>
          </label>
          {mode !== "draw" && (
            <div className="sf-seed">
              <label>
                Seed
                <input
                  aria-label="Seed"
                  inputMode="numeric"
                  value={seedText}
                  onChange={(e) => setSeedText(e.target.value)}
                />
              </label>
              <button
                onClick={() => {
                  if (!/^\d+$/.test(seedText.trim())) {
                    setMessage("Seed must be a whole number.");
                    return;
                  }
                  update({ seed: Number(seedText) });
                }}
              >
                Apply seed
              </button>
              <button
                onClick={() =>
                  update({
                    seed: crypto.getRandomValues(new Uint32Array(1))[0],
                  })
                }
              >
                Randomize seed
              </button>
            </div>
          )}
          {definitions[mode].params.map((p) => (
            <ParameterControl
              key={`${mode}:${p.name}`}
              name={p.label}
              value={Number(
                (config as unknown as Record<string, unknown>)[p.name],
              )}
              min={p.minimum}
              max={p.maximum}
              step={p.step}
              help={p.help}
              curve={p.curve}
              onChange={(n) => update({ [p.name]: n })}
              onError={setMessage}
            />
          ))}
          {mode === "procedural" && (
            <ParameterControl
              name="Arm length"
              value={configs.procedural.arm_length}
              min={0.1}
              max={2}
              step={0.05}
              onChange={(n) => update({ arm_length: n })}
              onError={setMessage}
            />
          )}
          {mode === "draw" && (
            <>
              <div className="sf-checks">
                {(["mirror", "constrain", "snap"] as const).map((k) => (
                  <label key={k}>
                    <input
                      type="checkbox"
                      checked={configs.draw[k]}
                      onChange={(e) => update({ [k]: e.target.checked })}
                    />
                    {
                      {
                        mirror: "Reflection (dihedral)",
                        constrain: "Constrain to active wedge",
                        snap: "Snap to guides",
                      }[k]
                    }
                  </label>
                ))}
                <label>
                  <input
                    type="checkbox"
                    checked={guides}
                    onChange={(e) => setGuides(e.target.checked)}
                  />{" "}
                  Show wedge guides
                </label>
              </div>
              <label>
                Tool
                <select
                  value={tool}
                  onChange={(e) => setTool(e.target.value as typeof tool)}
                >
                  <option value="draw">Draw</option>
                  <option value="erase">Erase symmetric stroke</option>
                  <option value="pan">Pan camera</option>
                </select>
              </label>
              <div className="sf-actions">
                <button
                  disabled={!drawing.current.canUndo}
                  onClick={() => {
                    drawing.current.undo();
                    setRevision((v) => v + 1);
                  }}
                >
                  Undo
                </button>
                <button
                  disabled={!drawing.current.canRedo}
                  onClick={() => {
                    drawing.current.redo();
                    setRevision((v) => v + 1);
                  }}
                >
                  Redo
                </button>
                <button onClick={reset}>Clear drawing</button>
              </div>
            </>
          )}
          {mode === "growth" && (
            <>
              <label>
                <input
                  type="checkbox"
                  checked={configs.growth.symmetric_noise}
                  onChange={(e) =>
                    update({ symmetric_noise: e.target.checked })
                  }
                />{" "}
                Symmetric irregularity
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={vapor}
                  onChange={(e) => setVapor(e.target.checked)}
                />{" "}
                Show vapour field
              </label>
              <div className="sf-actions">
                <button
                  disabled={
                    !frame || frame.reachedBoundary || frame.step >= MAX_STEPS
                  }
                  onClick={() => {
                    setReplay(0);
                    setRunning((v) => !v);
                  }}
                >
                  {running || replay ? "Pause" : "Start"}
                </button>
                <button
                  disabled={
                    !frame ||
                    running ||
                    !!replay ||
                    frame.reachedBoundary ||
                    frame.step >= MAX_STEPS
                  }
                  onClick={() => worker.current?.advance(1)}
                >
                  Single step
                </button>
                <button onClick={reset}>Restart</button>
              </div>
              <p className="sf-note">
                Simplified Reiter-inspired model, not an exact atmospheric
                simulation. Model parameter changes restart growth; speed
                changes apply live.
              </p>
            </>
          )}
          <button
            onClick={() => {
              setConfigs((v) => ({ ...v, [mode]: { ...defaults[mode] } }));
              setReplay(0);
              setEpoch((v) => v + 1);
              setPreset("");
              setMessage("Default parameters restored.");
            }}
          >
            Reset parameters
          </button>
          <div className="sf-exports">
            <button
              disabled={exporting || !!replay}
              onClick={() => save("png")}
            >
              Export PNG · 2048px
            </button>
            {mode !== "growth" && (
              <button disabled={exporting} onClick={() => save("svg")}>
                Export SVG
              </button>
            )}
            {mode !== "draw" && (
              <button disabled={!!replay} onClick={() => save("json")}>
                Download specimen
              </button>
            )}
            <label>
              Import specimen
              <input
                type="file"
                accept="application/json,.json"
                onChange={(e) => {
                  importFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </aside>
      </div>
      <p className="sf-message" role="status">
        {message || "All artwork and simulation data stay in this browser."}
      </p>
      <details className="sf-help">
        <summary>Interaction guide</summary>
        <p>
          Draw from any sector; symmetric copies follow your pointer. The active
          wedge clamps strokes at its edges. Select Erase to remove a stroke and
          all its copies. Shift-drag or select Pan to move the camera. Enable
          touch interaction before drawing or panning on a touchscreen; turn it
          off to scroll normally.
        </p>
        <p>
          Focus the canvas: + / − zoom, arrow keys pan, 0 fits artwork.
          Ctrl/Cmd+Z undoes drawing, Shift+Ctrl/Cmd+Z redoes. Space starts or
          pauses growth. Shortcuts are scoped to this simulator and do not run
          in form fields.
        </p>
        <p>
          PNG includes artwork only. SVG contains editable vector geometry for
          drawing and procedural modes. Growth specimens replay from their seed
          and step count. Growth always begins paused and pauses when the page
          is hidden.
        </p>
      </details>
    </section>
  );
}
