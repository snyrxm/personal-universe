import { useEffect, useRef } from "react";
import type { Settings } from "../engines/Ascii";
import { IconClose, IconRefresh } from "./Icons";
import type { AppView } from "./SiteHeader";

interface Props {
  open: boolean;
  view: AppView;
  onClose: () => void;
  settings: Settings;
  setSettings: (s: Settings) => void;
  quality: string;
  setQuality: (q: string) => void;
  reducedOverride: boolean;
  setReducedOverride: (v: boolean) => void;
  showDiagnostics: boolean;
  setShowDiagnostics: (v: boolean) => void;
  stats: string;
  hasCustomImage: boolean;
  uploadError: string;
  onUploadImage: (file?: File) => void;
  onClearImage: () => void;
  onResetCamera?: () => void;
}

export function SettingsDrawer({
  open,
  view,
  onClose,
  settings,
  setSettings,
  quality,
  setQuality,
  reducedOverride,
  setReducedOverride,
  showDiagnostics,
  setShowDiagnostics,
  stats,
  hasCustomImage,
  uploadError,
  onUploadImage,
  onClearImage,
  onResetCamera,
}: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const labelLevel =
    settings.labels <= 0.45 ? "sparse" : settings.labels >= 0.9 ? "all" : "balanced";

  return (
    <div
      className="settings-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className="settings-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div className="settings-head">
          <div>
            <p className="mono-meta settings-eyebrow">PREFERENCES</p>
            <h2 id="settings-title">Appearance &amp; Controls</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="ui-icon-btn"
            aria-label="Close preferences"
            onClick={onClose}
          >
            <IconClose size={16} />
          </button>
        </div>

        <div className="settings-body">
          <div className="settings-section">
            <label className="settings-field">
              <span>Visualization quality</span>
              <select
                aria-label="Visual quality"
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
              >
                {["Auto", "Low", "Medium", "High"].map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </label>

            <div className="settings-field">
              <span>Graph labels</span>
              <div className="segmented-group" role="group" aria-label="Graph label visibility">
                {(
                  [
                    ["sparse", "Sparse", 0.35],
                    ["balanced", "Balanced", 0.7],
                    ["all", "All", 1.0],
                  ] as const
                ).map(([key, label, value]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={labelLevel === key}
                    onClick={() => setSettings({ ...settings, labels: value })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="settings-check">
              <input
                type="checkbox"
                checked={reducedOverride}
                onChange={(e) => setReducedOverride(e.target.checked)}
              />
              <span>Reduce animation intensity</span>
            </label>

            <label className="settings-check">
              <input
                type="checkbox"
                checked={showDiagnostics}
                onChange={(e) => setShowDiagnostics(e.target.checked)}
              />
              <span>Show rendering diagnostics</span>
            </label>

            {view === "graph" && onResetCamera && (
              <button
                type="button"
                className="ui-btn-secondary settings-reset-btn"
                onClick={onResetCamera}
              >
                <IconRefresh size={15} />
                <span>Reset camera view</span>
              </button>
            )}
          </div>

          <details className="settings-details">
            <summary>Advanced particle settings</summary>
            <div className="settings-details-inner">
              <label className="settings-field">
                <span>Detail preset</span>
                <select
                  aria-label="Scene preset"
                  defaultValue="Balanced"
                  onChange={(e) => {
                    const v = e.target.value;
                    setSettings({
                      ...settings,
                      particles: v === "Minimal" ? 0.35 : v === "Dense" ? 0.75 : 0.55,
                      particleBrightness:
                        v === "Minimal" ? 0.65 : v === "Dense" ? 0.95 : 0.8,
                      filamentOpacity:
                        v === "Minimal" ? 0.14 : v === "Dense" ? 0.32 : 0.22,
                      separation: v === "Dense" ? 1.15 : 1.28,
                      labels: v === "Minimal" ? 0.4 : v === "Dense" ? 1 : 0.7,
                      intensity: v === "Minimal" ? 0.3 : 0.65,
                    });
                  }}
                >
                  <option value="Minimal">Minimal</option>
                  <option value="Balanced">Balanced</option>
                  <option value="Dense">Dense</option>
                </select>
              </label>

              {(
                [
                  ["particles", "Particle density", 0.1, 1, 0.05],
                  ["particleBrightness", "Particle brightness", 0.2, 1.2, 0.05],
                  ["filamentOpacity", "Edge visibility", 0.05, 0.6, 0.05],
                  ["separation", "Node spacing", 0.85, 1.8, 0.05],
                  ["intensity", "Pointer response", 0, 1, 0.05],
                ] as const
              ).map(([key, label, min, max, step]) => (
                <label className="settings-slider" key={key}>
                  <div>
                    <span>{label}</span>
                    <output>{settings[key].toFixed(2)}</output>
                  </div>
                  <input
                    aria-label={label}
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={settings[key]}
                    onChange={(e) =>
                      setSettings({ ...settings, [key]: Number(e.target.value) })
                    }
                  />
                </label>
              ))}
            </div>
          </details>

          {view === "home" && (
            <details className="settings-details">
              <summary>Image to ASCII studio</summary>
              <div className="settings-details-inner">
                <p className="settings-muted">
                  Convert any local image into interactive characters. Nothing leaves your browser.
                </p>
                <label className="settings-upload">
                  <span>Choose local image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => onUploadImage(e.target.files?.[0])}
                  />
                </label>
                {uploadError && (
                  <p className="settings-error" role="alert">
                    {uploadError}
                  </p>
                )}

                {(
                  [
                    ["density", "Grid density", 80, 320, 20],
                    ["brightness", "Brightness", -0.5, 0.5, 0.05],
                    ["contrast", "Contrast", 0.4, 2, 0.05],
                    ["edge", "Edge outline", 0, 2, 0.05],
                  ] as const
                ).map(([key, label, min, max, step]) => (
                  <label className="settings-slider" key={key}>
                    <div>
                      <span>{label}</span>
                      <output>{settings[key]}</output>
                    </div>
                    <input
                      aria-label={label}
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={settings[key]}
                      onChange={(e) =>
                        setSettings({ ...settings, [key]: Number(e.target.value) })
                      }
                    />
                  </label>
                ))}

                <label className="settings-field">
                  <span>Character ramp</span>
                  <select
                    value={settings.ramp}
                    onChange={(e) => setSettings({ ...settings, ramp: e.target.value })}
                  >
                    {[" .:-=+*#%@", " .·:+xX#@", " .01", " .░▒▓█"].map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="settings-check">
                  <input
                    type="checkbox"
                    checked={settings.invert}
                    onChange={(e) => setSettings({ ...settings, invert: e.target.checked })}
                  />
                  <span>Invert luminance</span>
                </label>
                <label className="settings-check">
                  <input
                    type="checkbox"
                    checked={settings.color}
                    onChange={(e) => setSettings({ ...settings, color: e.target.checked })}
                  />
                  <span>Spectrum color tint</span>
                </label>
                <label className="settings-check">
                  <input
                    type="checkbox"
                    checked={settings.parallax}
                    onChange={(e) => setSettings({ ...settings, parallax: e.target.checked })}
                  />
                  <span>Gentle parallax</span>
                </label>

                <div className="settings-export-row">
                  <button
                    type="button"
                    className="ui-btn-secondary"
                    onClick={() =>
                      window.dispatchEvent(new CustomEvent("ascii-export", { detail: "txt" }))
                    }
                  >
                    Export .TXT
                  </button>
                  <button
                    type="button"
                    className="ui-btn-secondary"
                    onClick={() =>
                      window.dispatchEvent(new CustomEvent("ascii-export", { detail: "png" }))
                    }
                  >
                    Export .PNG
                  </button>
                </div>

                {hasCustomImage && (
                  <button
                    type="button"
                    className="ui-btn-ghost"
                    onClick={onClearImage}
                  >
                    Restore generative particle field
                  </button>
                )}
              </div>
            </details>
          )}

          {showDiagnostics && stats && (
            <div className="settings-diagnostics" role="status">
              <p className="mono-meta">DIAGNOSTICS</p>
              <p>{stats}</p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
