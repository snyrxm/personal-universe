import { useEffect, useRef, useState } from "react";
import { useCamera } from "./camera";
import { Desktop } from "./Desktop";
import { Music, tracks } from "./Music";
import { BootLog, useMonitor } from "./Startup";
import "./apartment.css";

const fields = ["computers", "ruins", "garden"];

export function Apartment({ showProjects }: { showProjects: boolean }) {
  const { stage, view, moving, go } = useCamera();
  const { power, photo, ready, togglePower } = useMonitor(showProjects);
  const [field, setField] = useState(0);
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
        {fields.map((name, index) => (
          <div
            key={name}
            className={index === field ? "field current" : "field"}
            style={{ backgroundImage: `url(/scenes/${name}.jpg)` }}
          >
            <img src={`/scenes/${name}.jpg`} alt="" draggable={false} />
          </div>
        ))}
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
            onClick={() => setField((field + 1) % fields.length)}
          >
            Next view →
          </button>
          <button className="key" onClick={music}>
            <span aria-hidden="true">♫ </span>Music
          </button>
        </nav>
      )}
      <Music selected={track} select={select} open={queue} close={dismiss} />
    </main>
  );
}
