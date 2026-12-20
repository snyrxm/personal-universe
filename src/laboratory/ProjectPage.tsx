import { Suspense, useEffect, useState } from "react";
import { IconArrowLeft } from "../components/Icons";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { GallerySection } from "./components/GallerySection";
import { SourceDistribution } from "./components/SourceDistribution";
import type { GallerySpecimen, LabProject } from "./projects";
import SnowflakeSimulator from "./snowflake";
import { parseSpecimen } from "./snowflake/engine/specimen";
import type { SpecimenRequest } from "./snowflake/types";

interface Props {
  project: LabProject;
  showDiagnostics?: boolean;
  navigate: (path: string) => void;
}

export function ProjectPage({
  project,
  showDiagnostics = false,
  navigate,
}: Props) {
  const [specimenRequest, setSpecimenRequest] = useState<SpecimenRequest | null>(null);
  const [loadingSpecimenId, setLoadingSpecimenId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");

  const selected = new URLSearchParams(location.search).get("specimen");
  const preview = project.specimens.find(item => item.id === selected);
  useEffect(() => {
    if (preview?.specimenUrl) void handleLoadSpecimen(preview);
  }, [preview]);

  async function handleLoadSpecimen(item: GallerySpecimen) {
    if (!item.specimenUrl) return;
    setLoadingSpecimenId(item.id);
    setLoadError("");
    try {
      const res = await fetch(item.specimenUrl);
      if (!res.ok) throw new Error(`Could not load ${item.title} configuration.`);
      const parsed = parseSpecimen(await res.text());
      const note =
        item.id === "growth-wild-fern"
          ? `${item.title} loaded (browser MT19937 replay; original desktop plate used NumPy PCG64).`
          : undefined;
      setSpecimenRequest({
        id: item.id,
        nonce: Date.now(),
        specimen: parsed,
        note,
      });
      const frameEl = document.querySelector(".lab-sim-frame");
      frameEl?.scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start",
      });
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load specimen.");
    } finally {
      setLoadingSpecimenId(null);
    }
  }

  return (
    <article className="lab-page project-workspace-page">
      <div className="lab-shell lab-shell-wide">
        <div className="workspace-topbar">
          <div>
            <nav className="lab-crumb" aria-label="Breadcrumb">
              <button type="button" onClick={() => navigate("/laboratory")}>
                <IconArrowLeft size={14} />
                <span>Projects</span>
              </button>
              <span aria-hidden="true">/</span>
              <span>Snowflake Generator</span>
            </nav>
            <h1 className="workspace-title">Snowflake Generator</h1>
            <p className="workspace-sub">
              Interactive mirror symmetry, seeded branching, and cellular crystal growth.
            </p>
          </div>

          <div className="workspace-top-actions">
            <button
              type="button"
              className="ui-btn-secondary"
              onClick={() => navigate(project.routes.dossier)}
            >
              <span>How it works</span>
            </button>
            <a className="ui-btn-ghost" href="#gallery">
              <span>Specimens</span>
            </a>
            <a className="ui-btn-ghost" href="#source">
              <span>Source</span>
            </a>
          </div>
        </div>

        <div className="lab-sim-frame">
          <ErrorBoundary onNavigate={navigate} dossierPath={project.routes.dossier}>
            <Suspense
              fallback={
                <div className="lab-loading lab-studio-loading" role="status">
                  <span className="mono-meta">SNOWFLAKE GENERATOR / STUDIO</span>
                  <strong>Opening the workspace…</strong>
                </div>
              }
            >
              <SnowflakeSimulator
                initialMode={preview?.mode === "draw" ? "draw" : "procedural"}
                className="lab-sim-host"
                showDiagnostics={showDiagnostics}
                specimenRequest={specimenRequest}
              />
            </Suspense>
          </ErrorBoundary>
        </div>

        {loadError && (
          <p className="lab-error-note" role="alert">
            {loadError}
          </p>
        )}

        <GallerySection
          specimens={project.specimens}
          includeImportHint
          onLoadSpecimen={handleLoadSpecimen}
          loadingId={loadingSpecimenId}
        />

        <SourceDistribution
          distribution={project.distribution}
          sourceCommit={project.sourceCommit}
        />
      </div>
    </article>
  );
}
