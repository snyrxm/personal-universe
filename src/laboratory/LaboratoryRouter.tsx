import "./laboratory.css";
import { Laboratory } from "./Laboratory";
import { ProjectDossier } from "./ProjectDossier";
import { ProjectPage } from "./ProjectPage";
import { projectById } from "./projects";

interface Props {
  path: string;
  navigate: (path: string) => void;
  openTopic: (id: string, view?: "graph" | "dossier") => void;
}

export default function LaboratoryRouter({ path, navigate, openTopic }: Props) {
  const parts = path.replace(/\/+$/, "").split("/").filter(Boolean);
  const projectSlug = parts[1];
  const sub = parts[2];
  const project = projectSlug ? projectById(projectSlug) : undefined;

  if (project && sub === "dossier") {
    return (
      <ProjectDossier
        project={project}
        navigate={navigate}
        openTopic={openTopic}
      />
    );
  }

  if (project && !sub) {
    return (
      <ProjectPage
        project={project}
        navigate={navigate}
        openTopic={openTopic}
      />
    );
  }

  return <Laboratory navigate={navigate} openTopic={openTopic} />;
}
