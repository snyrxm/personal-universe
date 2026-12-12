import { useEffect, useRef, useState } from "react";
import { IconArrowUpRight, IconClose, IconDownload, IconPlay } from "../../components/Icons";
import type { GallerySpecimen } from "../projects";

interface Props {
  specimens: readonly GallerySpecimen[];
  includeImportHint?: boolean;
  onLoadSpecimen?: (specimen: GallerySpecimen) => void;
  loadingId?: string | null;
}

export function GallerySection({
  specimens,
  includeImportHint = true,
  onLoadSpecimen,
  loadingId = null,
}: Props) {
  const [active, setActive] = useState<GallerySpecimen | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [active]);

  return (
    <section className="lab-section" id="gallery" aria-labelledby="lab-gallery-heading">
      <div className="lab-section-head">
        <div>
          <p className="mono-meta lab-eyebrow">VERIFIED SPECIMEN ARCHIVE</p>
          <h2 id="lab-gallery-heading">Curated specimen gallery</h2>
        </div>
        {includeImportHint && (
          <p className="lab-muted">
            {onLoadSpecimen
              ? "Load any procedural or crystal growth specimen directly into the simulator above, or download its configuration (.json)."
              : "Download any procedural or growth configuration (.json) and import it inside the simulator."}
          </p>
        )}
      </div>

      <div className="lab-gallery-grid">
        {specimens.map((s) => (
          <article className="lab-specimen" key={s.id}>
            <button
              type="button"
              className="lab-specimen-thumb"
              onClick={() => setActive(s)}
              aria-label={`Inspect ${s.title} (${s.modeLabel})`}
            >
              <img
                src={s.image}
                alt={`${s.title} — ${s.modeLabel}`}
                loading="lazy"
                width={640}
                height={640}
              />
            </button>
            <div className="lab-specimen-meta">
              <p className="mono-meta lab-micro">
                {s.mode === "draw" ? "DRAW" : s.mode === "procedural" ? "GENERATE" : "GROW CRYSTAL"}
                {s.preset ? ` · ${s.preset.toUpperCase()}` : ""}
              </p>
              <h3>{s.title}</h3>
              <p className="lab-specimen-params">{s.parametersSummary}</p>
              <p className="lab-muted">{s.caption}</p>
              <div className="lab-specimen-links">
                {onLoadSpecimen && s.specimenUrl && (
                  <button
                    type="button"
                    className="lab-spec-load"
                    disabled={loadingId === s.id}
                    onClick={() => onLoadSpecimen(s)}
                  >
                    <IconPlay size={13} />
                    <span>{loadingId === s.id ? "Loading…" : "Load in simulator"}</span>
                  </button>
                )}
                <button type="button" onClick={() => setActive(s)}>
                  <span>Inspect</span>
                  <IconArrowUpRight size={13} />
                </button>
                {s.specimenUrl && (
                  <a href={s.specimenUrl} download={`${s.id}.json`}>
                    <IconDownload size={13} />
                    <span>.json</span>
                  </a>
                )}
                {s.svgUrl && (
                  <a href={s.svgUrl} download={`${s.id}.svg`}>
                    <IconDownload size={13} />
                    <span>.svg</span>
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        className="lab-dialog"
        aria-labelledby="lab-dialog-title"
        onClose={() => setActive(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setActive(null);
        }}
      >
        {active && (
          <div className="lab-dialog-body">
            <div className="lab-dialog-head">
              <div>
                <p className="mono-meta lab-micro">
                  {active.modeLabel.toUpperCase()} · THEME {active.theme.toUpperCase()}
                </p>
                <h3 id="lab-dialog-title">{active.title}</h3>
              </div>
              <button
                type="button"
                className="ui-icon-btn"
                onClick={() => setActive(null)}
                aria-label="Close inspection"
              >
                <IconClose size={16} />
              </button>
            </div>
            <div className="lab-dialog-grid">
              <img
                src={active.image}
                alt={`${active.title} enlarged specimen`}
                width={640}
                height={640}
              />
              <dl className="lab-provenance">
                <div>
                  <dt>Mode</dt>
                  <dd>{active.modeLabel}</dd>
                </div>
                <div>
                  <dt>Preset</dt>
                  <dd>{active.preset ?? "Custom wedge strokes"}</dd>
                </div>
                <div>
                  <dt>Seed</dt>
                  <dd>{active.seed !== null ? active.seed : "N/A (hand-drawn)"}</dd>
                </div>
                <div>
                  <dt>Theme</dt>
                  <dd>{active.theme}</dd>
                </div>
                <div>
                  <dt>Growth steps</dt>
                  <dd>{active.steps !== null ? active.steps.toLocaleString() : "N/A (vector)"}</dd>
                </div>
                <div>
                  <dt>Parameters</dt>
                  <dd>{active.parametersSummary}</dd>
                </div>
                <div>
                  <dt>Source</dt>
                  <dd>{active.sourceImplementation}</dd>
                </div>
                <div>
                  <dt>Source commit</dt>
                  <dd>
                    <code>{active.sourceCommit.slice(0, 12)}</code>
                  </dd>
                </div>
                <div>
                  <dt>Parity note</dt>
                  <dd>{active.parityNote}</dd>
                </div>
              </dl>
            </div>
            <div className="lab-dialog-actions">
              {onLoadSpecimen && active.specimenUrl && (
                <button
                  type="button"
                  className="ui-btn-primary"
                  onClick={() => {
                    onLoadSpecimen(active);
                    setActive(null);
                  }}
                >
                  <IconPlay size={14} />
                  <span>Load in simulator</span>
                </button>
              )}
              {active.specimenUrl && (
                <a className="ui-btn-secondary" href={active.specimenUrl} download={`${active.id}.json`}>
                  Download .json
                </a>
              )}
              {active.svgUrl && (
                <a className="ui-btn-secondary" href={active.svgUrl} download={`${active.id}.svg`}>
                  Download .svg
                </a>
              )}
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
