import { Laboratory } from "./Laboratory";
import { ProjectDossier } from "./ProjectDossier";
import { ProjectPage } from "./ProjectPage";
import { projectById } from "./projects";
import "./laboratory.css";

interface Props {
  path: string;
  showDiagnostics?: boolean;
  navigate: (path: string) => void;
  openTopic: (id: string, view?: "graph" | "dossier") => void;
}

export default function LaboratoryRouter({
  path,
  showDiagnostics = false,
  navigate,
  openTopic,
}: Props) {
  const clean = path.replace(/\/+$/, "") || "/laboratory";
  const snowflake = projectById("snowflake")!;

  if (clean === "/laboratory") {
    return <Laboratory navigate={navigate} openTopic={openTopic} />;
  }

  if (clean === "/laboratory/snowflake") {
    return (
      <ProjectPage
        project={snowflake}
        showDiagnostics={showDiagnostics}
        navigate={navigate}
        openTopic={openTopic}
      />
    );
  }

  if (clean === "/laboratory/snowflake/dossier") {
    return (
      <ProjectDossier
        project={snowflake}
        navigate={navigate}
        openTopic={openTopic}
      />
    );
  }

  return <Laboratory navigate={navigate} openTopic={openTopic} />;
}
