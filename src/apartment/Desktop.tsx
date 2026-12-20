import { useEffect, useRef, useState } from "react";
import { projects } from "../laboratory/projects";

const project = projects[0];

function Glyph({ name }: { name: "folder" | "music" | "snow" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      shapeRendering="crispEdges"
    >
      {name === "folder" ? (
        <>
          <path
            fill="currentColor"
            fillOpacity=".16"
            d="M2 19V4h8l2 2h10v13z"
          />
          <path d="M2 9h20M4 16v-5" />
        </>
      ) : name === "music" ? (
        <>
          <path d="M8 17V6l12-3v12M8 9l12-3" />
          <path fill="currentColor" d="M3 16h5v3H3zm12-3h5v3h-5z" />
        </>
      ) : (
        <path d="M12 0v22M2 6l20 10M2 16 22 6M9 2l3 3 3-3M9 20l3-3 3 3M6 4v4H2m16-4v4h4M2 14h4v4m16-4h-4v4" />
      )}
    </svg>
  );
}

function Clock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 10000);
    return () => clearInterval(interval);
  }, []);
  return <time>{time.toTimeString().slice(0, 5)}</time>;
}

function Projects({ close }: { close: () => void }) {
  const [full, expand] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    toggle.current?.focus({ preventScroll: true });
  }, []);
  return (
    <section
      className={full ? "files expanded" : "files"}
      aria-label="Projects"
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <header onDoubleClick={() => expand(!full)}>
        <strong>Projects</strong>
        <button
          ref={toggle}
          onClick={() => expand(!full)}
          onDoubleClick={(e) => e.stopPropagation()}
          aria-label={full ? "Restore" : "Expand"}
        >
          {full ? "❐" : "□"}
        </button>
        <button aria-label="Close projects" onClick={close}>
          ×
        </button>
      </header>
      <div className="path">
        Desktop / Projects /{" "}
        <a href={project.routes.experiment}>Snowflake Generator</a>
      </div>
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
    </section>
  );
}

type Props = {
  initialOpen: boolean;
  active: boolean;
  music: () => void;
  playing: string;
};

export function Desktop({ initialOpen, active, music, playing }: Props) {
  const [open, setOpen] = useState(initialOpen);
  const folder = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => folder.current?.focus({ preventScroll: true }));
  };
  return (
    <div className="glass" inert={!active}>
      <div className="phosphor">
        <h1 aria-label="Manas">
          <svg viewBox="0 0 45 9" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M0 9V0h2v1h1v1h1v1h1V2h1V1h1V0h2v9H7V4H6v1H5v1H4V5H3V4H2v5z
            M11 2h6v1h1v6h-7V8h-1V6h1V5h5V4h-5z M12 6.5v1h4v-1z
            M19 9V2h7v1h1v6h-2V4h-4v5z
            M29 2h6v1h1v6h-7V8h-1V6h1V5h5V4h-5z M30 6.5v1h4v-1z
            M38 2h7v2h-6v1h5v1h1v2h-1v1h-7V7h6V6h-5V5h-1V3h1z"
            />
          </svg>
        </h1>
        <p className="desktop-bio">
          <span>student and c++ developer</span> <span>based in India</span>
        </p>
        <nav className="shortcuts" aria-label="Desktop">
          <button ref={folder} onClick={() => setOpen(true)}>
            <Glyph name="folder" />
            <span>Projects</span>
          </button>
          <a href={project.routes.experiment}>
            <Glyph name="snow" />
            <span>Snowflake</span>
          </a>
        </nav>
        {open && <Projects close={close} />}
        <div className="utility">
          <button
            aria-label="Toggle projects"
            aria-pressed={open}
            onClick={() => (open ? close() : setOpen(true))}
          >
            <Glyph name="folder" />
          </button>
          <button onClick={music}>
            <Glyph name="music" />
            Music
          </button>
          <span>{playing || (open ? "Projects" : "")}</span>
          <Clock />
        </div>
      </div>
    </div>
  );
}
