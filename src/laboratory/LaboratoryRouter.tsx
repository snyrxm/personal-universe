import { ProjectDossier } from "./ProjectDossier";
import { ProjectPage } from "./ProjectPage";
import { projectById } from "./projects";
import "./laboratory.css";
import "./dossier.css";

interface Props {
  path: string;
  navigate: (path: string) => void;
}

export default function LaboratoryRouter({ path, navigate }: Props) {
  const project = projectById("snowflake")!;
  return path === project.routes.dossier ? (
    <ProjectDossier project={project} navigate={navigate} />
  ) : (
    <ProjectPage project={project} navigate={navigate} />
  );
}
