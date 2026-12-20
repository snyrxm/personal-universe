import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "@fontsource/vt323/latin-400.css";
import "./styles/tokens.css";
import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Apartment } from "./apartment/Apartment";
import { projects } from "./laboratory/projects";

const Laboratory = lazy(() => import("./laboratory/LaboratoryRouter"));
const path = location.pathname
  .replace(/\/+$/, "")
  .replace(/^\/projects(?=\/|$)/, "/laboratory");
const { experiment, dossier } = projects[0].routes;
createRoot(document.getElementById("root")!).render(
  path === experiment || path === dossier ? (
    <Suspense fallback={<p role="status">Opening Snowflake Generator…</p>}>
      <Laboratory path={path} navigate={(url) => location.assign(url)} />
    </Suspense>
  ) : (
    <Apartment showProjects={path === "/laboratory"} />
  ),
);
