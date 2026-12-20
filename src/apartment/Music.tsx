import { useEffect, useRef } from "react";

// Apple Music song embeds. Load only the selected song.
export const tracks = [
  ["Desert Flower", "Guitarra Azul", "desert-flower/533605721?i=533605756"],
  ["Rain", "Jesse Cook", "rain/1815285414?i=1815285448"],
  ["Aranjuez", "Robert Michaels", "aranjuez/762069138?i=762069150"],
  ["Playa Del Sol", "Robert Michaels", "playa-del-sol/762069138?i=762069146"],
  [
    "Barcelona Nights",
    "Ottmar Liebert",
    "barcelona-nights/712872790?i=712872796",
  ],
  [
    "Bajo las Estrellas",
    "Guitarra Azul",
    "bajo-las-estrellas/293470047?i=293470263",
  ],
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
  const hide = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) (track ? hide : first).current?.focus();
  }, [open, track]);

  // Keep the same audio frame mounted when minimized or changing scenes.
  return (
    <aside
      aria-label="Music"
      className="player"
      hidden={!open}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <header>
        {track ? (
          <a
            href={"https://music.apple.com/us/album/" + track[2]}
            target="_blank"
            rel="noopener noreferrer"
          >
            {track[0]} ↗
          </a>
        ) : (
          "Apple Music previews"
        )}
        {track && (
          <button onClick={() => select(-1)} aria-label="Stop music">
            Stop
          </button>
        )}
        <button
          ref={hide}
          onClick={close}
          aria-label={track ? "Minimize player" : "Close playlist"}
        >
          {track ? "Minimize" : "×"}
        </button>
      </header>
      {track && (
        <div className="deck">
          <p>Press Play, then minimize to keep listening.</p>
          <iframe
            title={track[0] + " by " + track[1]}
            allow="autoplay; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
            src={"https://embed.music.apple.com/us/album/" + track[2]}
          />
        </div>
      )}
      <div className="queue">
        {tracks.map(([name, artist, id], i) => (
          <button
            key={id}
            ref={i === 0 ? first : undefined}
            aria-pressed={selected === i}
            onClick={() => select(i)}
          >
            {name}
            <small>{artist}</small>
          </button>
        ))}
      </div>
    </aside>
  );
}
