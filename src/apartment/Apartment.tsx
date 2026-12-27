import { useEffect, useRef, useState } from "react";
import { useCamera } from "./camera";
import { Desktop } from "./Desktop";
import { Music, tracks } from "./Music";
import { BootLog, useMonitor } from "./Startup";
import "./apartment.css";
import { Meadow } from "./Meadow";

export function Apartment({ showProjects }: { showProjects: boolean }) {
  const { stage, view, moving, go } = useCamera();
  const { power, photo, ready, togglePower } = useMonitor(showProjects);
  const [advance, setAdvance] = useState(0);
  const [queue, setQueue] = useState(false);
  const [track, select] = useState(-1);
  const back = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const outside = view === "outside";
  const previousView = useRef(view);

  function music() {
    if (!queue) opener.current = document.activeElement as HTMLElement;
    setQueue(!queue);
  }
  function dismiss() {
    setQueue(false);
    opener.current?.focus({ preventScroll: true });
  }
  function travel() {
    setQueue(false);
    go(outside ? "desktop" : "outside");
  }
  useEffect(() => {
    if (moving || previousView.current === view) return;
    previousView.current = view;
    if (outside) back.current?.focus({ preventScroll: true });
    else if (power === "off") {
      stage.current
        ?.querySelector<HTMLElement>(".monitor-power")
        ?.focus({ preventScroll: true });
    } else {
      const plane = stage.current;
      const target =
        plane?.querySelector<HTMLElement>(".files header button") ??
        plane?.querySelector<HTMLElement>(".shortcuts button");
      target?.focus({ preventScroll: true });
    }
  }, [view, moving, power, stage]);

  return (
    <main
      className="apartment"
      ref={stage}
      data-view={view}
      aria-busy={moving || power === "boot"}
    >
      <div className="landscape" aria-hidden="true">
        <Meadow active={outside && !moving} advance={advance} />
        {outside && (
          <div className="pollen">
            {Array.from({ length: 44 }, (_, i) => (
              <span
                key={i}
                style={{
                  left: ((i * 37) % 100) + "%",
                  top: ((i * 67) % 100) + "%",
                  animationDelay: -i * 1.37 + "s",
                  animationDuration: 7 + (i % 6) + "s",
                }}
              >
                {["0", "1", "*", ".", "+"][i % 5]}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="interior" inert={moving || outside}>
        <div className="surround" />
        <div className="plane" data-power={power}>
          <img
            ref={photo}
            className="room-photo"
            width="1672"
            height="941"
            fetchPriority="high"
            src="/scenes/apartment.png"
            alt="A cream CRT computer on a sunlit desk beside an open window"
            draggable={false}
          />
          <div className="reveal" />
          {power === "boot" && ready && <BootLog />}
          <Desktop
            active={!outside && !moving}
            initialOpen={showProjects}
            music={music}
            musicOpen={queue && !outside}
            playing={tracks[track]?.[0] ?? ""}
          />
          <button
            className="monitor-power"
            aria-label="Monitor power"
            aria-pressed={power !== "off"}
            title={power === "off" ? "Turn screen on" : "Turn screen off"}
            onClick={() => {
              setQueue(false);
              togglePower();
            }}
          />
        </div>
        <div className="leave" aria-hidden="true" onClick={travel} />
        <a
          className="coffee-support key"
          href="https://buymeacoffee.com/snyrxm"
          target="_blank"
          rel="noopener noreferrer"
          title="Support Manas on Buy Me a Coffee"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8zM17 9h2a2.5 2.5 0 0 1 0 5h-2M3 22h17M8 5V2M13 5V2" />
          </svg>
          <span>Buy me a coffee <small>Support my work</small></span>
        </a>
        <button className="grass key" onClick={travel}>
          Touch Grass <span aria-hidden="true">↗</span>
        </button>
      </div>
      {outside && !moving && (
        <nav className="outdoors" aria-label="Meadow">
          <button className="key" ref={back} onClick={travel}>
            <span aria-hidden="true">← </span>Back to desktop
          </button>
          <button
            className="key"
            onClick={() => setAdvance((value) => value + 1)}
          >
            Next view →
          </button>
          <button className="key" onClick={music}>
            <span aria-hidden="true">♫ </span>Music
          </button>
        </nav>
      )}
      <div className={outside ? "outdoor-player" : "desktop-player"}>
        <Music
          selected={track}
          select={select}
          open={queue}
          close={dismiss}
          desktop={!outside}
        />
      </div>
    </main>
  );
}
