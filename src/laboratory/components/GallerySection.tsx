import { useEffect, useRef, useState } from "react";
import type { GallerySpecimen } from "../projects";

interface Props {
  specimens: readonly GallerySpecimen[];
  includeImportHint?: boolean;
}

export function GallerySection({ specimens, includeImportHint = true }: Props) {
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
          <p className="lab-eyebrow">VERIFIED SPECIMEN ARCHIVE</p>
          <h2 id="lab-gallery-heading">Specimen gallery</h2>
        </div>
        {includeImportHint && (
          <p className="lab-muted">
            Download any procedural or growth configuration (.json) and load it via
            the simulator’s <strong>Import specimen</strong> control.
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
              <img src={s.image} alt={`${s.title} — ${s.modeLabel}`} loading="lazy" width={640} height={640} />
            </button>
            <div className="lab-specimen-meta">
              <p className="lab-micro">
                {s.modeLabel.toUpperCase()}
                {s.preset ? ` · ${s.preset.toUpperCase()}` : ""}
              </p>
              <h3>{s.title}</h3>
              <p className="lab-specimen-params">{s.parametersSummary}</p>
              <p className="lab-muted">{s.caption}</p>
              <div className="lab-specimen-links">
                <button type="button" onClick={() => setActive(s)}>
                  Inspect plate ↗
                </button>
                {s.specimenUrl && (
                  <a href={s.specimenUrl} download={`${s.id}.json`}>
                    Specimen .json ↓
                  </a>
                )}
                {s.svgUrl && (
                  <a href={s.svgUrl} download={`${s.id}.svg`}>
                    Vector .svg ↓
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
                <p className="lab-micro">
                  {active.modeLabel.toUpperCase()} · THEME {active.theme.toUpperCase()}
                </p>
                <h3 id="lab-dialog-title">{active.title}</h3>
              </div>
              <button type="button" onClick={() => setActive(null)} aria-label="Close inspection">
                Close ×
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
              {active.specimenUrl && (
                <a className="lab-btn" href={active.specimenUrl} download={`${active.id}.json`}>
                  Download specimen .json ↓
                </a>
              )}
              {active.svgUrl && (
                <a className="lab-btn" href={active.svgUrl} download={`${active.id}.svg`}>
                  Download vector .svg ↓
                </a>
              )}
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
