import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "./styles/tokens.css";
import "./style.css";

import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { nodes } from "./core/data";
import type { Settings } from "./engines/Ascii";
import type { OrganismCameraActions } from "./engines/Organism";
import { SiteHeader, type AppView } from "./components/SiteHeader";
import { SettingsDrawer } from "./components/SettingsDrawer";
import { HomePage } from "./features/HomePage";
import { ExploreView } from "./features/ExploreView";
import { Dossier } from "./features/Dossier";

const LaboratoryRouter = lazy(() => import("./laboratory/LaboratoryRouter"));

const isLabPath = (p: string) =>
  p === "/laboratory" ||
  p.startsWith("/laboratory/") ||
  p === "/projects" ||
  p.startsWith("/projects/");

const normalizeLabPath = (p: string) =>
  p.startsWith("/projects") ? p.replace(/^\/projects/, "/laboratory") : p;

const currentView = (): AppView =>
  location.pathname === "/"
    ? "home"
    : isLabPath(location.pathname)
      ? "lab"
      : location.pathname.endsWith("/dossier")
        ? "dossier"
        : "graph";

const INITIAL_SETTINGS: Settings = {
  particles: 0.65,
  particleBrightness: 0.85,
  filamentOpacity: 0.22,
  separation: 1.25,
  labels: 0.7,
  density: 280,
  brightness: 0.04,
  contrast: 1.05,
  edge: 0.5,
  intensity: 0.65,
  invert: false,
  color: false,
  parallax: false,
  ramp: " .:-=+*#%@",
};

function App() {
  const [view, setView] = useState<AppView>(currentView);
  const [selected, setSelected] = useState<string | null>(
    location.pathname.startsWith("/knowledge/")
      ? location.pathname.split("/")[2] || null
      : null,
  );
  const [labPath, setLabPath] = useState<string>(() =>
    normalizeLabPath(location.pathname),
  );
  const [panel, setPanel] = useState(false);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("All");
  const [stats, setStats] = useState("");
  const [settings, setSettings] = useState<Settings>(INITIAL_SETTINGS);
  const [quality, setQuality] = useState("Auto");
  const [reducedOverride, setReducedOverride] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const cameraRef = useRef<OrganismCameraActions | null>(null);

  const node = selected ? nodes.find((n) => n.id === selected) ?? null : null;

  function route(nextView: AppView, id: string | null = null) {
    setPanel(false);
    setView(nextView);
    setSelected(id);
    const nextUrl = id
      ? `/knowledge/${id}${nextView === "dossier" ? "/dossier" : ""}`
      : nextView === "graph"
        ? "/universe"
        : "/";
    if (location.pathname !== nextUrl) {
      history.pushState({}, "", nextUrl);
    }
    if (nextView !== "graph") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }

  function navigateLab(path: string) {
    const canonical = normalizeLabPath(path);
    setPanel(false);
    setView("lab");
    setSelected(null);
    setLabPath(canonical);
    if (location.pathname !== canonical) {
      history.pushState({}, "", canonical);
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  useEffect(() => {
    const onPop = () => {
      setView(currentView());
      setSelected(
        location.pathname.startsWith("/knowledge/")
          ? location.pathname.split("/")[2] || null
          : null,
      );
      setLabPath(normalizeLabPath(location.pathname));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function loadImage(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImage(img);
      setError("");
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setError("This image could not be decoded.");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  const isLightDossier =
    (view === "dossier" && !!node) ||
    (view === "lab" && labPath.replace(/\/+$/, "") === "/laboratory/snowflake/dossier");

  return (
    <div className={`app-shell${view === "graph" ? " is-explore-mode" : ""}`}>
      <SiteHeader
        view={view}
        settingsOpen={panel}
        onToggleSettings={() => setPanel((v) => !v)}
        onNavigateHome={() => route("home")}
        onNavigateExplore={() => route("graph", selected)}
        onNavigateProjects={() => navigateLab("/laboratory")}
        lightSurface={isLightDossier}
      />

      <main className="app-main">
        {view === "lab" ? (
          <Suspense
            fallback={
              <article className="lab-page">
                <div className="lab-shell">
                  <div className="lab-loading" role="status">
                    Loading Projects…
                  </div>
                </div>
              </article>
            }
          >
            <LaboratoryRouter
              path={labPath}
              showDiagnostics={showDiagnostics}
              navigate={navigateLab}
              openTopic={(id, v = "dossier") => route(v, id)}
            />
          </Suspense>
        ) : view === "dossier" && node ? (
          <Dossier
            key={node.id}
            topic={node}
            visit={(id) => route("dossier", id)}
            back={() => route("graph", node.id)}
            openLab={navigateLab}
          />
        ) : view === "home" ? (
          <HomePage
            settings={settings}
            quality={quality}
            image={image}
            reduced={reducedOverride}
            showDiagnostics={showDiagnostics}
            stats={stats}
            onStats={setStats}
            onExplore={() => route("graph")}
            onOpenTopic={(id, v = "graph") => route(v, id)}
            onOpenLab={navigateLab}
          />
        ) : (
          <ExploreView
            selected={selected}
            category={category}
            setCategory={setCategory}
            quality={quality}
            settings={settings}
            reduced={reducedOverride}
            showDiagnostics={showDiagnostics}
            stats={stats}
            onStats={setStats}
            onSelect={(id) => route("graph", id)}
            onOpenDossier={(id) => route("dossier", id)}
            onOpenLab={navigateLab}
            cameraRef={cameraRef}
          />
        )}
      </main>

      <SettingsDrawer
        open={panel}
        view={view}
        onClose={() => setPanel(false)}
        settings={settings}
        setSettings={setSettings}
        quality={quality}
        setQuality={setQuality}
        reducedOverride={reducedOverride}
        setReducedOverride={setReducedOverride}
        showDiagnostics={showDiagnostics}
        setShowDiagnostics={setShowDiagnostics}
        stats={stats}
        hasCustomImage={!!image}
        uploadError={error}
        onUploadImage={loadImage}
        onClearImage={() => setImage(null)}
        onResetCamera={
          view === "graph" ? () => cameraRef.current?.fitMap() : undefined
        }
      />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
