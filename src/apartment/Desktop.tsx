import { useEffect, useRef, useState } from "react";
import { projects } from "../laboratory/projects";

import { apps, DesktopWindow, Glyph, type AppName } from "./Windows";

function Clock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 10000);
    return () => clearInterval(interval);
  }, []);
  return <time>{time.toTimeString().slice(0, 5)}</time>;
}

type Props = {
  initialOpen: boolean;
  active: boolean;
  music: () => void;
  playing: string;
  musicOpen: boolean;
};

export function Desktop({
  initialOpen,
  active,
  music,
  playing,
  musicOpen,
}: Props) {
  const [app, setApp] = useState<AppName | null>(initialOpen ? "Work" : null);
  const [directEntry, setDirectEntry] = useState(initialOpen);
  const opener = useRef<HTMLButtonElement | null>(null);
  const close = () => {
    setDirectEntry(false);
    setApp(null);
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  };
  function launch(name: AppName, button: HTMLButtonElement) {
    if (musicOpen) music();
    if (app === name && !musicOpen) return close();
    setDirectEntry(false);
    opener.current = button;
    setApp(name);
  }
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
          {apps.map((name) => (
            <button key={name} onClick={(e) => launch(name, e.currentTarget)}>
              <Glyph name={name} />
              <span>{name}</span>
            </button>
          ))}
          <button disabled>
            <Glyph name="CV" />
            <span>CV</span>
          </button>
        </nav>
        {app && (
          <div hidden={musicOpen}>
            <DesktopWindow
              key={app}
              app={app}
              close={close}
              initialProject={
                directEntry && app === "Work" ? projects[0] : undefined
              }
            />
          </div>
        )}
        <div className="utility">
          {apps.map((name) => (
            <button
              key={name}
              aria-label={"Toggle " + name}
              title={name}
              aria-pressed={!musicOpen && app === name}
              onClick={(e) => launch(name, e.currentTarget)}
            >
              <Glyph name={name} />
            </button>
          ))}
          <button onClick={music} aria-pressed={musicOpen}>
            <Glyph name="Music" />
            Music
          </button>
          <span>{musicOpen ? "Music" : app || playing}</span>
          <Clock />
        </div>
      </div>
    </div>
  );
}
