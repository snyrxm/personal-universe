import { useEffect, useRef, useState, type FormEvent } from "react";
import { projects, type LabProject } from "../laboratory/projects";

const icons = {
  Work: "M2 19V4h8l2 2h10v13z M2 9h20M4 16v-5",
  "About me": "M5 2h11l4 4v14H5z M16 2v5h4 M8 10h9M8 13h9M8 16h7",
  Profiles: "M2 7h20v12H2z M8 7V3h8v4M2 12h20M7 11v3M17 11v3",
  Journal: "M4 2h16v18H4z M7 2v18M10 7h7M10 11h7M10 15h5",
  Contact: "M2 5h20v13H2z M2 5l10 8L22 5",
  CV: "M3 2h15l3 3v15H3z M7 2v6h9V2M13 3v4M7 20v-8h10v8M9 15h6",
  Music: "M8 17V6l12-3v12M8 9l12-3 M3 16h5v3H3zM15 14h5v3h-5z",
  LinkedIn: "M3 2h18v18H3z M7 9v8M7 5v2M11 9v8M11 12q6-7 6 1v4",
  Codeforces: "M3 9h4v10H3z M10 3h4v16h-4z M17 12h4v7h-4z",
  LeetCode:
    "M16 1L5 12q-2 2 1 5l2 2q3 3 7 0l3-3 M7 10l2-2q3-3 7 0l2 2M12 13h10",
  Linktree: "M12 1v9M3 9h18M5 2l14 14M19 2L5 16M12 14v7",
};
export const apps = [
  "Work",
  "About me",
  "Profiles",
  "Journal",
  "Contact",
] as const;
export type AppName = (typeof apps)[number];

export function Glyph({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      data-glyph={name}
      viewBox="0 0 24 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      shapeRendering="crispEdges"
    >
      <path d={icons[name]} />
    </svg>
  );
}

const profiles = [
  ["LinkedIn", "https://www.linkedin.com/in/manas-shrivastava-411863331/"],
  ["Codeforces", "https://codeforces.com/profile/snyrxm"],
  ["LeetCode", "https://leetcode.com/u/snyrxm/"],
  ["Linktree", "https://linktr.ee/Manas.Shrivastava"],
] as const;

const email = "manasshrivastava06@gmail.com";

function Contact() {
  function compose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = [
      data.get("message"),
      "",
      data.get("sender"),
      data.get("email"),
    ].join("\r\n");
    location.href =
      "mailto:" +
      email +
      "?subject=" +
      encodeURIComponent(String(data.get("subject"))) +
      "&body=" +
      encodeURIComponent(body);
  }
  return (
    <form className="letter" onSubmit={compose}>
      <span>To</span>
      <a href={"mailto:" + email}>{email}</a>
      <label>
        From
        <input
          name="sender"
          autoComplete="name"
          placeholder="Your name"
          maxLength={80}
          required
        />
      </label>
      <label>
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="Your email"
          required
        />
      </label>
      <label>
        Subject
        <input name="subject" maxLength={150} required pattern=".*\S.*" />
      </label>
      <label>
        Message
        <textarea rows={3} name="message" maxLength={1500} required />
      </label>
      <button type="submit">Open email draft ↗</button>
    </form>
  );
}

export function DesktopWindow({
  app,
  close,
  initialProject,
}: {
  app: AppName;
  close: () => void;
  initialProject?: LabProject;
}) {
  const [full, expand] = useState(false);
  const [project, setProject] = useState(initialProject);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    toggle.current?.focus({ preventScroll: true });
  }, [project]);
  return (
    <section
      className={full ? "files expanded" : "files"}
      aria-label={app}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <header onDoubleClick={() => expand(!full)}>
        <strong>{app === "Contact" ? "New message" : app}</strong>
        <button
          ref={toggle}
          onClick={() => expand(!full)}
          onDoubleClick={(e) => e.stopPropagation()}
          aria-label={full ? "Restore" : "Expand"}
        >
          {full ? "❐" : "□"}
        </button>
        <button aria-label={"Close " + app} onClick={close}>
          ×
        </button>
      </header>
      <div className="path">
        Desktop /{" "}
        {project ? (
          <>
            <button
              aria-label="Back to Work"
              onClick={() => setProject(undefined)}
            >
              Work
            </button>{" "}
            / <a href={project.routes.experiment}>{project.shortTitle}</a>
          </>
        ) : (
          app
        )}
      </div>
      {app === "Work" &&
        (project ? (
          <>
            <div className="previews">
              {project.specimens.map((item) => (
                <a
                  key={item.id}
                  href={project.routes.experiment + "?specimen=" + item.id}
                >
                  <img src={item.image} alt="" />
                  <span>{item.title}</span>
                </a>
              ))}
            </div>
            <footer>
              <a href={project.routes.experiment}>Open simulator ↗</a>
              <a href={project.routes.dossier}>How it works</a>
            </footer>
          </>
        ) : (
          <div className="folder-list">
            {projects.map((item) => (
              <button key={item.id} onClick={() => setProject(item)}>
                <Glyph name="Work" />
                {item.shortTitle}
              </button>
            ))}
          </div>
        ))}
      {app === "Profiles" && (
        <div className="folder-list profiles">
          {profiles.map(([name, url]) => (
            <a href={url} target="_blank" rel="noopener noreferrer" key={name}>
              <Glyph name={name} />
              {name} ↗
            </a>
          ))}
        </div>
      )}
      {app === "Contact" && <Contact />}
      {app === "About me" && (
        <div className="page-copy">
          <h2>Manas Shrivastava</h2>
          <p>I'm a student and C++ developer based in India.</p>
          <p>
            My Snowflake Simulator explores symmetry, recursion and crystal
            growth.
          </p>
          <a href={projects[0].routes.experiment}>
            Open Snowflake Simulator ↗
          </a>
        </div>
      )}
      {app === "Journal" && (
        <div className="page-copy">
          {projects.map((item) => (
            <a className="entry" href={item.routes.dossier} key={item.id}>
              <strong>{item.shortTitle} · How it works ↗</strong>
              <span>{item.category}</span>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
