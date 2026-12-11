import { byId } from "../core/data";
import { projects } from "./projects";

interface Props {
  navigate: (path: string) => void;
  openTopic: (id: string, view?: "graph" | "dossier") => void;
}

export function Laboratory({ navigate, openTopic }: Props) {
  return (
    <article className="lab-page">
      <div className="lab-shell">
        <p className="lab-eyebrow">PERSONAL DIGITAL UNIVERSE · LABORATORY</p>
        <h1>Laboratory</h1>
        <p className="lab-lead">
          An experimental archive of computational instruments, mathematical
          simulations, and source-linked software studies. Each entry combines
          executable browser geometry with its underlying algorithms and desktop
          provenance.
        </p>

        <div className="lab-ascii-rule" aria-hidden="true">
          * · * · * · HEXAGONAL SYMMETRY &amp; LOCAL DIFFUSION · * · * · *
        </div>

        {projects.map((project) => (
          <section
            className="lab-feature"
            key={project.id}
            aria-labelledby={`lab-project-${project.id}`}
          >
            <div>
              <p className="lab-eyebrow">{project.code}</p>
              <h2 id={`lab-project-${project.id}`}>{project.title}</h2>
              <p className="lab-lead">{project.summary}</p>

              <dl className="lab-specs">
                <div>
                  <dt>Discipline</dt>
                  <dd>{project.category}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>{project.status}</dd>
                </div>
                <div>
                  <dt>Modes</dt>
                  <dd>Mirror drawing · Procedural · Cellular growth</dd>
                </div>
                <div>
                  <dt>Source commit</dt>
                  <dd>
                    <code>{project.sourceCommit.slice(0, 7)}</code> · Python
                    3.11+ / TypeScript
                  </dd>
                </div>
              </dl>

              <div className="lab-actions">
                <button
                  type="button"
                  className="lab-btn-primary"
                  onClick={() => navigate(project.routes.experiment)}
                >
                  Open experiment ↗
                </button>
                <button
                  type="button"
                  className="lab-btn"
                  onClick={() => navigate(project.routes.dossier)}
                >
                  Read scientific dossier ↗
                </button>
                <a
                  className="lab-btn"
                  href={project.originalRepo}
                  target="_blank"
                  rel="noreferrer"
                >
                  Original Python source ↗
                </a>
              </div>

              <div className="lab-tags" aria-label="Related knowledge topics">
                {project.relatedTopicIds.slice(0, 7).map((topicId) => {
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
            </div>

            <figure className="lab-feature-plate">
              <img
                src={project.coverArtwork.src}
                alt={project.coverArtwork.alt}
                width={640}
                height={640}
              />
              <figcaption>{project.coverArtwork.caption}</figcaption>
            </figure>
          </section>
        ))}
      </div>
    </article>
  );
}
