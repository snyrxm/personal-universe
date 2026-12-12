import { useState } from "react";
import { byId } from "../core/data";
import { domainStyleFor } from "../core/domains";
import { IconArrowRight, IconArrowUpRight } from "../components/Icons";
import { projects } from "./projects";

interface Props {
  navigate: (path: string) => void;
  openTopic: (id: string, view?: "graph" | "dossier") => void;
}

export function Laboratory({ navigate, openTopic }: Props) {
  const [selectedPlateIdx, setSelectedPlateIdx] = useState(0);

  return (
    <article className="lab-page projects-catalogue">
      <div className="lab-shell">
        <header className="projects-hero">
          <p className="mono-meta lab-eyebrow">SELECTED COMPUTATIONAL WORKS</p>
          <h1>Projects</h1>
          <p className="lab-lead">
            Interactive software experiments uniting mathematical geometry,
            diffusion systems, and open source reproducibility.
          </p>
        </header>

        {projects.map((project) => {
          const showcasePlates = [
            project.specimens.find((s) => s.id === "growth-stellar"),
            project.specimens.find((s) => s.id === "procedural-plate"),
            project.specimens.find((s) => s.id === "mirror-drawing"),
          ].filter(Boolean);
          const activePlate = showcasePlates[selectedPlateIdx] ?? showcasePlates[0];

          return (
            <section
              className="project-showcase surface-light"
              key={project.id}
              aria-labelledby={`lab-project-${project.id}`}
            >
              <div className="project-showcase-copy">
                <p className="mono-meta project-code">
                  {project.category.toUpperCase()}
                </p>
                <h2 id={`lab-project-${project.id}`}>Snowflake Generator</h2>
                <p className="project-summary">{project.summary}</p>

                <div className="project-specs-list">
                  <div>
                    <span className="mono-meta">MODES</span>
                    <p>Draw · Generate · Grow crystal</p>
                  </div>
                  <div>
                    <span className="mono-meta">EXPORTS</span>
                    <p>2048px PNG · Vector SVG · Reproducible .json</p>
                  </div>
                  <div>
                    <span className="mono-meta">RUNTIME</span>
                    <p>Client-side Canvas 2D &amp; Web Worker + Python 3.11+ source</p>
                  </div>
                </div>

                <div className="lab-actions">
                  <button
                    type="button"
                    className="ui-btn-primary"
                    onClick={() => navigate(project.routes.experiment)}
                  >
                    <span>Try simulation</span>
                    <IconArrowRight size={16} />
                  </button>
                  <button
                    type="button"
                    className="ui-btn-secondary"
                    onClick={() => navigate(project.routes.dossier)}
                  >
                    <span>How it works</span>
                  </button>
                  <a
                    className="ui-btn-ghost"
                    href={project.originalRepo}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span>GitHub source</span>
                    <IconArrowUpRight size={15} />
                  </a>
                </div>

                <div className="project-topics-wrap">
                  <p className="mono-meta project-topics-label">CONNECTED CONCEPTS</p>
                  <div className="lab-tags" aria-label="Related knowledge topics">
                    {project.relatedTopicIds.slice(0, 6).map((topicId) => {
                      const topic = byId.get(topicId);
                      if (!topic) return null;
                      const ds = domainStyleFor(topic.category);
                      return (
                        <button
                          type="button"
                          key={topic.id}
                          onClick={() => openTopic(topic.id, "graph")}
                        >
                          <span
                            className="domain-marker"
                            data-shape={ds.shape}
                            style={{ "--domain-color": ds.color } as React.CSSProperties}
                          />
                          <span>{topic.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="project-showcase-media">
                {activePlate && (
                  <figure className="project-plate-figure">
                    <img
                      src={activePlate.image}
                      alt={`${activePlate.title} — ${activePlate.modeLabel}`}
                      width={640}
                      height={640}
                    />
                    <figcaption>
                      <strong>{activePlate.title}</strong>
                      <span>{activePlate.caption}</span>
                    </figcaption>
                  </figure>
                )}

                <div className="project-plate-thumbs" role="group" aria-label="Preview specimen modes">
                  {showcasePlates.map((sp, i) => (
                    <button
                      type="button"
                      key={sp!.id}
                      className={`plate-thumb-btn${i === selectedPlateIdx ? " is-active" : ""}`}
                      aria-pressed={i === selectedPlateIdx}
                      onClick={() => setSelectedPlateIdx(i)}
                    >
                      <img src={sp!.image} alt="" width={64} height={64} />
                      <span>
                        {sp!.mode === "growth"
                          ? "Grow crystal"
                          : sp!.mode === "procedural"
                            ? "Generate"
                            : "Draw"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </article>
  );
}
