import { useEffect, useRef } from "react";

// Artist uploads and distributor-supplied recordings. Never proxy media.
export const tracks = [
  ["Desert Flower", "Guitarra Azul", "KojTdZPtq-o"],
  ["Rain", "Jesse Cook", "rain/1815285414?i=1815285448"],
  ["Aranjuez", "Robert Michaels", "YYVvEM2XFeU"],
  ["Playa Del Sol", "Robert Michaels", "tbaPoOgpauY"],
  [
    "Barcelona Nights",
    "Ottmar Liebert",
    "barcelona-nights/712872790?i=712872796",
  ],
  ["Bajo las Estrellas", "Guitarra Azul", "v4Heu4XMN-g"],
  ["After the Rain", "Ottmar Liebert", "after-the-rain/712769932?i=712770121"],
];

type Props = {
  selected: number;
  select: (index: number) => void;
  open: boolean;
  close: () => void;
};

export function Music({ selected, select, open, close }: Props) {
  const first = useRef<HTMLButtonElement>(null);
  const track = tracks[selected];
  const source = track?.[2];
  const apple = source?.includes("/");
  const link = apple
    ? "https://music.apple.com/us/album/" + source
    : "https://www.youtube.com/watch?v=" + source;
  useEffect(() => {
    if (open) first.current?.focus();
  }, [open]);

  // A single mounted, visible frame keeps playback and provider controls
  // intact during camera travel. Dismissing the queue doesn't stop it.
  return (
    <aside
      aria-label="Music"
      className="player"
      hidden={!open && !track}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      {open && (
        <div className="queue">
          <header>
            Music{" "}
            <button onClick={close} aria-label="Close playlist">
              ×
            </button>
          </header>
          {tracks.map(([name, artist, id], i) => (
            <button
              key={id}
              ref={i === 0 ? first : undefined}
              aria-pressed={selected === i}
              onClick={() => {
                select(i);
                close();
              }}
            >
              {name}
              <small>
                {artist}
                {id.includes("/") ? " · Preview" : ""}
              </small>
            </button>
          ))}
        </div>
      )}
      {track && (
        <div className="deck">
          <header>
            <a href={link} target="_blank" rel="noopener noreferrer">
              {track[0]} ↗
            </a>
            <button onClick={() => select(-1)} aria-label="Stop music">
              ×
            </button>
          </header>
          {apple && <p>Press Play for the Apple Music preview.</p>}
          <iframe
            className={apple ? "apple" : ""}
            title={track[0] + " by " + track[1]}
            allow="autoplay; encrypted-media; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            src={
              apple
                ? "https://embed.music.apple.com/us/album/" + source
                : `https://www.youtube-nocookie.com/embed/${track[2]}?autoplay=1&playsinline=1&rel=0`
            }
          />
        </div>
      )}
    </aside>
  );
}
