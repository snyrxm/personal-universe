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
import {
  IconBrush,
  IconDownload,
  IconEraser,
  IconFit,
  IconHelp,
  IconMaximize,
  IconMinimize,
  IconPan,
  IconPause,
  IconPlay,
  IconRedo,
  IconRefresh,
  IconStep,
  IconUndo,
  IconUpload,
  IconZoomIn,
  IconZoomOut,
} from "../../components/Icons";
import "./simulator.css";

export type { SnowflakeSimulatorProps, SpecimenRequest } from "./types";

const MODE_LABELS: Record<Mode, string> = {
  draw: "Draw",
  procedural: "Generate",
  growth: "Grow crystal",
};

const GROWTH_THUMBNAILS: Record<string, string> = {
  Stellar: "/laboratory/snowflake/growth_stellar.webp",
  "Delicate Plate": "/laboratory/snowflake/growth_delicate_plate.webp",
  "Wild Fern": "/laboratory/snowflake/growth_wild_fern.webp",
};

const THEMES: readonly { name: ThemeName; swatch: string }[] = [
  { name: "Ice", swatch: "#78B8F5" },
  { name: "Aurora", swatch: "#76CDA4" },
  { name: "Crystal", swatch: "#BC91EC" },
  { name: "Monochrome", swatch: "#E5E5E5" },
];

function PresetMiniSvg({ geometry }: { geometry: Geometry }) {
  const pathData = useMemo(() => {
    const out: string[] = [];
    const maxLines = 180;
    const step = Math.max(1, Math.floor(geometry.length / maxLines));
    for (let i = 0; i < geometry.length; i += step) {
      const poly = geometry[i];
      if (poly.points.length < 2) continue;
      out.push(
        poly.points
          .map(
            (pt, idx) =>
              `${idx === 0 ? "M" : "L"}${(32 + pt.x * 24).toFixed(1)},${(32 - pt.y * 24).toFixed(1)}`,
          )
          .join(""),
      );
    }
    return out.join("");
  }, [geometry]);

  return (
    <svg viewBox="0 0 64 64" width={40} height={40} aria-hidden="true" className="sf-preset-svg">
      <path d={pathData} fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export default function SnowflakeSimulator({
  initialMode = "draw",
  className = "",
  showDiagnostics = false,
  specimenRequest = null,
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
    [exporting, setExporting] = useState(false),
    [helpOpen, setHelpOpen] = useState(false),
    [fullscreen, setFullscreen] = useState(false);
  const [view, setView] = useState<Camera>(() => camera(640, 640)),
    [renderMs, setRenderMs] = useState(0);
  const [seedText, setSeedText] = useState(String(defaults.procedural.seed));

  const rootRef = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    drawing = useRef(new MirrorDrawing()),
    renderer = useRef(new ArtworkRenderer()),
    worker = useRef<GrowthClient | null>(null);
  const gesture = useRef<{ id: number; point: Vec; pan: boolean } | null>(null),
    alive = useRef(true);

  const procedural = useMemo(
    () => generate(configs.procedural),
    [configs.procedural],
  );

  const proceduralThumbnails = useMemo(() => {
    const entries = Object.entries(definitions.procedural.presets) as [
      string,
      Partial<typeof defaults.procedural>,
    ][];
    return entries.map(([name, override]) => ({
      name,
      geometry: generate({ ...defaults.procedural, ...override }).geometry,
    }));
  }, []);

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
    const onFsChange = () => {
      setFullscreen(document.fullscreenElement === rootRef.current);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && fullscreen && document.fullscreenElement !== rootRef.current) {
        setFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("keydown", onKey);
    };
  }, [fullscreen]);

  useEffect(() => {
    if (!specimenRequest) return;
    const s = specimenRequest.specimen;
    drawing.current.cancel();
    gesture.current = null;
    setRunning(false);
    setMode(s.mode);
    setTheme(s.theme);
    setPreset("");
    setConfigs((v) => ({ ...v, [s.mode]: s.parameters }));
    setReplay(s.mode === "growth" ? s.steps : 0);
    setEpoch((v) => v + 1);
    setView((v) => ({ ...v, zoom: 1, panX: 0, panY: 0, fitRadius: 1 }));
    setRevision((v) => v + 1);
    setMessage(
      specimenRequest.note ||
        (s.mode === "growth" && s.steps
          ? `Replaying specimen to step ${s.steps.toLocaleString()}…`
          : "Specimen loaded."),
    );
  }, [specimenRequest?.nonce]);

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
  }, [mode, fullscreen]);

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
            : "Parameters changed. Crystal restarted for reproducibility."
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
    } else setConfigs((v) => ({ ...v, procedural: { ...defaults.procedural } }));
    setMessage("");
  }

  function fit() {
    const radius =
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

  async function toggleFullscreen() {
    const el = rootRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen && !fullscreen) {
        await el.requestFullscreen();
      } else {
        setFullscreen((v) => !v);
      }
    } catch {
      setFullscreen((v) => !v);
    }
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
    if ((e.target as HTMLElement).matches("input,select,textarea,button")) return;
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
      throw Error("Specimen configs are available for Generate and Grow crystal modes.");
    if (mode === "growth" && !frame)
      throw Error("Wait for crystal initialization.");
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
      if (file.size > 20000) throw Error("Configuration file exceeds 20 KB limit.");
      const s = parseSpecimen(await file.text());
      if (!alive.current) return;
      changeMode(s.mode);
      setTheme(s.theme);
      setConfigs((v) => ({ ...v, [s.mode]: s.parameters }));
      setReplay(s.mode === "growth" ? s.steps : 0);
      setEpoch((v) => v + 1);
      setMessage(
        s.mode === "growth" && s.steps
          ? `Replaying specimen to step ${s.steps.toLocaleString()}…`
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
          throw Error("Wait for crystal initialization.");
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
      setMessage(`Saved ${kind.toUpperCase()} artwork.`);
    } catch (e) {
      error(e);
    } finally {
      if (alive.current) setExporting(false);
    }
  }

  const primaryParamNames =
    mode === "draw"
      ? new Set(["symmetry", "line_width"])
      : mode === "procedural"
        ? new Set(["symmetry", "depth", "branch_sites"])
        : new Set(["steps_per_frame"]);

  const allParams = definitions[mode].params;
  const essentialParams = allParams.filter((p) => primaryParamNames.has(p.name));
  const advancedParams = allParams.filter((p) => !primaryParamNames.has(p.name));

  return (
    <section
      ref={rootRef}
      className={`snowflake-simulator${fullscreen ? " is-fullscreen" : ""} ${className}`}
      aria-label="Snowflake Generator workspace"
      onKeyDown={keyboard}
    >
      {/* Top Mode & Studio Utility Bar */}
      <div className="sf-toolbar">
        <div className="sf-modes" role="group" aria-label="Simulation mode">
          {(["draw", "procedural", "growth"] as const).map((m) => (
            <button
              key={m}
              type="button"
              className="sf-mode-btn"
              aria-pressed={mode === m}
              onClick={() => changeMode(m)}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>

        <div className="sf-util-actions">
          <label className="sf-import-btn" title="Load specimen configuration JSON">
            <IconUpload size={14} />
            <span>Import JSON</span>
            <input
              type="file"
              aria-label="Import specimen"
              accept="application/json,.json"
              onChange={(e) => {
                importFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>

          <button
            type="button"
            className="sf-util-btn"
            aria-expanded={helpOpen}
            onClick={() => setHelpOpen((v) => !v)}
            title="Interaction shortcuts & tips"
          >
            <IconHelp size={15} />
            <span>Help</span>
          </button>

          <button
            type="button"
            className="sf-util-btn"
            aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={fullscreen ? "Exit fullscreen" : "Fullscreen workspace"}
            onClick={toggleFullscreen}
          >
            {fullscreen ? <IconMinimize size={15} /> : <IconMaximize size={15} />}
            <span className="sf-util-label">{fullscreen ? "Exit" : "Fullscreen"}</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="sf-workspace">
        {/* Dominant Artwork Canvas */}
        <div className="sf-stage">
          <canvas
            ref={canvas}
            tabIndex={0}
            aria-label={`${MODE_LABELS[mode]} canvas. Focus for zoom, pan, or Space to pause growth.`}
            style={{ touchAction: interact ? "none" : "pan-y" }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={(e) => finish(e)}
            onPointerCancel={(e) => finish(e, true)}
            onLostPointerCapture={(e) => finish(e, true)}
          />

          <div className="sf-canvas-status">
            <span className="sf-status-pill">
              {mode === "growth"
                ? `${(frame?.step ?? 0).toLocaleString()} steps · ${(frame?.frozenCount ?? 0).toLocaleString()} cells${
                    frame?.reachedBoundary
                      ? " · Complete"
                      : frame?.step === MAX_STEPS
                        ? " · Step cap"
                        : ""
                  }`
                : `${geometry.length.toLocaleString()} segments${
                    mode === "procedural" && procedural.truncated ? " (capped)" : ""
                  }`}
            </span>
            {showDiagnostics && (
              <span className="sf-status-pill sf-status-diag">
                {renderMs.toFixed(1)} ms render
                {mode === "growth" && frame ? ` · ${frame.computeMs.toFixed(1)} ms worker` : ""}
              </span>
            )}
          </div>

          <div className="sf-canvas-hud" role="toolbar" aria-label="Canvas camera controls">
            <button
              type="button"
              className="sf-hud-btn"
              onClick={() =>
                setView((v) =>
                  zoomAt(v, { x: v.width / 2, y: v.height / 2 }, 1.25),
                )
              }
              aria-label="Zoom in"
              title="Zoom in"
            >
              <IconZoomIn size={15} />
            </button>
            <button
              type="button"
              className="sf-hud-btn"
              onClick={() =>
                setView((v) =>
                  zoomAt(v, { x: v.width / 2, y: v.height / 2 }, 0.8),
                )
              }
              aria-label="Zoom out"
              title="Zoom out"
            >
              <IconZoomOut size={15} />
            </button>
            <button
              type="button"
              className="sf-hud-btn sf-hud-text"
              onClick={fit}
              title="Fit artwork to frame"
            >
              <IconFit size={14} />
              <span>Fit</span>
            </button>
            <button
              type="button"
              className="sf-hud-btn sf-hud-text"
              onClick={() =>
                setView((v) => ({
                  ...v,
                  zoom: 1,
                  panX: 0,
                  panY: 0,
                  fitRadius: 1,
                }))
              }
              title="Reset camera view"
            >
              <IconRefresh size={14} />
              <span>Reset</span>
            </button>

            <label className="sf-touch-pill" title="Enable touch gestures directly on canvas">
              <input
                type="checkbox"
                checked={interact}
                onChange={(e) => setInteract(e.target.checked)}
              />
              <span>Touch draw / pan</span>
            </label>
          </div>
        </div>

        {/* Clean Essential Studio Panel */}
        <aside className="sf-controls" aria-label="Simulation controls">
          {/* Primary Action Zone */}
          {mode === "growth" && (
            <div className="sf-block">
              <div className="sf-playback-row">
                <button
                  type="button"
                  className="sf-btn-primary"
                  disabled={
                    !frame || frame.reachedBoundary || frame.step >= MAX_STEPS
                  }
                  onClick={() => {
                    setReplay(0);
                    setRunning((v) => !v);
                  }}
                >
                  {running || replay ? <IconPause size={15} /> : <IconPlay size={15} />}
                  <span>{running || replay ? "Pause" : "Start"}</span>
                </button>
                <button
                  type="button"
                  className="sf-btn-secondary"
                  disabled={
                    !frame ||
                    running ||
                    !!replay ||
                    frame.reachedBoundary ||
                    frame.step >= MAX_STEPS
                  }
                  onClick={() => worker.current?.advance(1)}
                  title="Advance simulation 1 step"
                >
                  <IconStep size={15} />
                  <span>Step</span>
                </button>
                <button
                  type="button"
                  className="sf-btn-secondary"
                  onClick={reset}
                  title="Restart crystal growth"
                >
                  <IconRefresh size={15} />
                </button>
              </div>
            </div>
          )}

          {mode === "draw" && (
            <div className="sf-block">
              <p className="sf-section-label">Tool</p>
              <div className="sf-segmented">
                <button
                  type="button"
                  aria-pressed={tool === "draw"}
                  onClick={() => setTool("draw")}
                >
                  <IconBrush size={14} />
                  <span>Brush</span>
                </button>
                <button
                  type="button"
                  aria-pressed={tool === "erase"}
                  onClick={() => setTool("erase")}
                >
                  <IconEraser size={14} />
                  <span>Eraser</span>
                </button>
                <button
                  type="button"
                  aria-pressed={tool === "pan"}
                  onClick={() => setTool("pan")}
                >
                  <IconPan size={14} />
                  <span>Pan</span>
                </button>
              </div>

              <div className="sf-history-row">
                <button
                  type="button"
                  className="sf-btn-secondary"
                  disabled={!drawing.current.canUndo}
                  onClick={() => {
                    drawing.current.undo();
                    setRevision((v) => v + 1);
                  }}
                >
                  <IconUndo size={14} />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  className="sf-btn-secondary"
                  disabled={!drawing.current.canRedo}
                  onClick={() => {
                    drawing.current.redo();
                    setRevision((v) => v + 1);
                  }}
                >
                  <IconRedo size={14} />
                  <span>Redo</span>
                </button>
                <button type="button" className="sf-btn-secondary" onClick={reset}>
                  Clear
                </button>
              </div>
            </div>
          )}

          {mode === "procedural" && (
            <div className="sf-block">
              <div className="sf-playback-row">
                <button
                  type="button"
                  className="sf-btn-primary"
                  onClick={() =>
                    update({
                      seed: crypto.getRandomValues(new Uint32Array(1))[0],
                    })
                  }
                >
                  <IconRefresh size={15} />
                  <span>Randomize seed</span>
                </button>
              </div>
              <div className="sf-seed-row">
                <label className="sf-seed-input-wrap">
                  <span>Seed</span>
                  <input
                    aria-label="Seed"
                    inputMode="numeric"
                    value={seedText}
                    onChange={(e) => setSeedText(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="sf-btn-secondary"
                  onClick={() => {
                    if (!/^\d+$/.test(seedText.trim())) {
                      setMessage("Seed must be a whole number.");
                      return;
                    }
                    update({ seed: Number(seedText) });
                  }}
                >
                  Apply
                </button>
              </div>
            </div>
          )}

          {/* Presets */}
          <div className="sf-block">
            <p className="sf-section-label">Preset</p>
            {mode === "procedural" ? (
              <div className="sf-preset-cards" role="group" aria-label="Procedural presets">
                {proceduralThumbnails.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    className={`sf-preset-card${preset === item.name ? " is-active" : ""}`}
                    aria-pressed={preset === item.name}
                    onClick={() => applyPreset(item.name)}
                  >
                    <PresetMiniSvg geometry={item.geometry} />
                    <span>{item.name}</span>
                  </button>
                ))}
              </div>
            ) : mode === "growth" ? (
              <div className="sf-preset-cards" role="group" aria-label="Crystal growth presets">
                {Object.keys(definitions.growth.presets).map((name) => {
                  const thumb = GROWTH_THUMBNAILS[name];
                  return (
                    <button
                      key={name}
                      type="button"
                      className={`sf-preset-card${preset === name ? " is-active" : ""}`}
                      aria-pressed={preset === name}
                      onClick={() => applyPreset(name)}
                    >
                      {thumb && (
                        <img src={thumb} alt="" width={40} height={40} className="sf-preset-img" />
                      )}
                      <span>{name}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="sf-preset-pills">
                {Object.keys(definitions.draw.presets).map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={preset === name}
                    onClick={() => applyPreset(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Artwork Palette Theme */}
          <div className="sf-block">
            <p className="sf-section-label">Artwork appearance</p>
            <div className="sf-theme-pills" role="group" aria-label="Artwork theme">
              {THEMES.map((t) => (
                <button
                  key={t.name}
                  type="button"
                  aria-pressed={theme === t.name}
                  onClick={() => setTheme(t.name)}
                >
                  <span
                    className="sf-theme-swatch"
                    style={{ background: t.swatch }}
                    aria-hidden="true"
                  />
                  <span>{t.name}</span>
                </button>
              ))}
            </div>
            {mode === "growth" && (
              <label className="sf-check-inline">
                <input
                  type="checkbox"
                  checked={vapor}
                  onChange={(e) => setVapor(e.target.checked)}
                />
                <span>Show surrounding vapour field</span>
              </label>
            )}
          </div>

          {/* Essential Sliders */}
          <div className="sf-block">
            {essentialParams.map((p) => (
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
          </div>

          {/* Collapsible Advanced Mathematical Parameters */}
          <details className="sf-advanced">
            <summary>Advanced settings</summary>
            <div className="sf-advanced-body">
              {mode === "growth" && (
                <div className="sf-seed-row">
                  <label className="sf-seed-input-wrap">
                    <span>Seed</span>
                    <input
                      aria-label="Seed"
                      inputMode="numeric"
                      value={seedText}
                      onChange={(e) => setSeedText(e.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    className="sf-btn-secondary"
                    onClick={() => {
                      if (!/^\d+$/.test(seedText.trim())) {
                        setMessage("Seed must be a whole number.");
                        return;
                      }
                      update({ seed: Number(seedText) });
                    }}
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    className="sf-btn-secondary"
                    onClick={() =>
                      update({
                        seed: crypto.getRandomValues(new Uint32Array(1))[0],
                      })
                    }
                  >
                    Random
                  </button>
                </div>
              )}

              {advancedParams.map((p) => (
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
                <div className="sf-checks">
                  {(["mirror", "constrain", "snap"] as const).map((k) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        checked={configs.draw[k]}
                        onChange={(e) => update({ [k]: e.target.checked })}
                      />
                      <span>
                        {
                          {
                            mirror: "Reflection (dihedral)",
                            constrain: "Constrain to active wedge",
                            snap: "Snap to guides",
                          }[k]
                        }
                      </span>
                    </label>
                  ))}
                  <label>
                    <input
                      type="checkbox"
                      checked={guides}
                      onChange={(e) => setGuides(e.target.checked)}
                    />
                    <span>Show wedge guides</span>
                  </label>
                </div>
              )}

              {mode === "growth" && (
                <>
                  <label className="sf-check-inline">
                    <input
                      type="checkbox"
                      checked={configs.growth.symmetric_noise}
                      onChange={(e) =>
                        update({ symmetric_noise: e.target.checked })
                      }
                    />
                    <span>Symmetric irregularity</span>
                  </label>
                  <p className="sf-note">
                    Simplified Reiter-inspired 2D model. Changing parameters restarts growth for determinism; speed updates live.
                  </p>
                </>
              )}

              <button
                type="button"
                className="sf-btn-secondary sf-reset-params"
                onClick={() => {
                  setConfigs((v) => ({ ...v, [mode]: { ...defaults[mode] } }));
                  setReplay(0);
                  setEpoch((v) => v + 1);
                  setPreset("");
                  setMessage("Default parameters restored.");
                }}
              >
                Reset defaults
              </button>
            </div>
          </details>

          {/* Always-Accessible Export Bar */}
          <div className="sf-exports">
            <button
              type="button"
              className="sf-btn-primary"
              disabled={exporting || !!replay}
              onClick={() => save("png")}
            >
              <IconDownload size={15} />
              <span>Export PNG · 2048px</span>
            </button>
            <div className="sf-export-secondary">
              {mode !== "growth" && (
                <button
                  type="button"
                  className="sf-btn-secondary"
                  disabled={exporting}
                  onClick={() => save("svg")}
                >
                  Export SVG
                </button>
              )}
              {mode !== "draw" && (
                <button
                  type="button"
                  className="sf-btn-secondary"
                  disabled={!!replay}
                  onClick={() => save("json")}
                >
                  Save config .json
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Status & Contextual Help Strip */}
      {message && (
        <p className="sf-message" role="status">
          {message}
        </p>
      )}

      {helpOpen && (
        <div className="sf-help-panel">
          <p>
            <strong>Draw:</strong> Sketch inside any wedge; copies mirror in real
            time. Hold Shift-drag or choose Pan to move the canvas, or select Eraser
            to remove strokes symmetrically. Enable <em>Touch draw / pan</em> to draw
            with a finger without scrolling the page.
          </p>
          <p>
            <strong>Shortcuts (focus canvas):</strong> + / − zoom, arrow keys pan,
            0 fits view, Space starts/pauses crystal growth, Ctrl/Cmd+Z undoes,
            Shift+Ctrl/Cmd+Z redoes.
          </p>
          <p>
            <strong>Formats:</strong> PNG renders clean 2048px artwork only. SVG exports
            world-space vectors in Draw and Generate modes. Growth specimens replay
            deterministically from seed and step count inside your browser.
          </p>
        </div>
      )}
    </section>
  );
}
