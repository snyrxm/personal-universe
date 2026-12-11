import { Suspense } from "react";
import { byId } from "../core/data";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { GallerySection } from "./components/GallerySection";
import { SourceDistribution } from "./components/SourceDistribution";
import type { LabProject } from "./projects";
import SnowflakeSimulator from "./snowflake";

interface Props {
  project: LabProject;
  navigate: (path: string) => void;
  openTopic: (id: string, view?: "graph" | "dossier") => void;
}

export function ProjectPage({ project, navigate, openTopic }: Props) {
  return (
    <article className="lab-page">
      <div className="lab-shell lab-shell-wide">
        <nav className="lab-crumb" aria-label="Laboratory breadcrumb">
          <button type="button" onClick={() => navigate("/laboratory")}>
            ← Laboratory
          </button>
          <span>/</span>
          <span>{project.code}</span>
          <span>/</span>
          <span>{project.shortTitle}</span>
        </nav>

        <div className="lab-workspace-head">
          <div>
            <p className="lab-eyebrow">
              {project.code} · {project.category.toUpperCase()}
            </p>
            <h1>{project.title}</h1>
            <p className="lab-lead">
              Local browser port of the Python/Pygame symmetry and crystal growth
              engine. Switch modes in the instrument toolbar below, export
              2048px PNGs or vector SVGs, or import any specimen JSON from the
              archive.
            </p>
          </div>
          <div className="lab-actions">
            <button
              type="button"
              className="lab-btn-primary"
              onClick={() => navigate(project.routes.dossier)}
            >
              Scientific dossier ↗
            </button>
            <a className="lab-btn" href="#gallery">
              Specimen gallery ↓
            </a>
            <a className="lab-btn" href="#source">
              Desktop &amp; source ↓
            </a>
            <button
              type="button"
              className="lab-btn"
              onClick={() => openTopic("snowflake-generator", "graph")}
            >
              Atlas node ↗
            </button>
          </div>
        </div>

        <div className="lab-sim-frame">
          <ErrorBoundary
            onNavigate={navigate}
            dossierPath={project.routes.dossier}
          >
            <Suspense
              fallback={
                <div className="lab-loading" role="status">
                  Initializing local Snowflake simulator…
                </div>
              }
            >
              <SnowflakeSimulator
                initialMode="procedural"
                className="lab-sim-host"
              />
            </Suspense>
          </ErrorBoundary>
        </div>

        <GallerySection specimens={project.specimens} includeImportHint />

        <SourceDistribution
          distribution={project.distribution}
          sourceCommit={project.sourceCommit}
        />

        <section className="lab-section" aria-labelledby="lab-atlas-links">
          <p className="lab-eyebrow">KNOWLEDGE ATLAS CONNECTIONS</p>
          <h2 id="lab-atlas-links">Related concepts</h2>
          <p className="lab-muted">
            Canonical subjects in the Knowledge Atlas connected to{" "}
            {project.shortTitle}.
          </p>
          <div className="lab-tags">
            {project.relatedTopicIds.map((topicId) => {
              const topic = byId.get(topicId);
              if (!topic) return null;
              return (
                <button
                  type="button"
                  key={topic.id}
                  onClick={() => openTopic(topic.id, "dossier")}
                >
                  {topic.title} ↗
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </article>
  );
}
