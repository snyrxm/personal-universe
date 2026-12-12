import { useState } from "react";
import { ancestry, byId, children, readings, relations, type Topic } from "../core/data";
import { personal, recordsFor, snapshots, statusOf } from "../core/activity";
import { domainStyleFor } from "../core/domains";
import {
  IconArrowLeft,
  IconArrowRight,
  IconArrowUpRight,
  IconBookmark,
} from "../components/Icons";
import { Activity } from "./Activity";

export function Dossier({
  topic,
  visit,
  back,
  openLab,
}: {
  topic: Topic;
  visit: (id: string) => void;
  back: () => void;
  openLab?: (path: string) => void;
}) {
  const path = ancestry(topic.id),
    reading = readings(topic.id),
    events = recordsFor(topic.id);
  const competitive = topic.id === "competitive-programming";
  const [bookmark, setBookmark] = useState(() => {
    try {
      return !!localStorage.getItem("bookmark/" + topic.id);
    } catch {
      return false;
    }
  });

  const stats = Object.entries(snapshots);
  const solved = events.filter((e) => e.firstSolve);
  const difficulties = new Map<string, number>();
  for (const e of solved) {
    if (e.difficulty != null) {
      difficulties.set(
        String(e.difficulty),
        (difficulties.get(String(e.difficulty)) ?? 0) + 1,
      );
    }
  }

  const domain = domainStyleFor(topic.category);
  const isSnowflakeLinked = [
    "snowflake-generator",
    "mirror-drawing",
    "crystal-growth",
    "hexagonal-lattices",
  ].includes(topic.id);
  const subtopics = children(topic.id);
  const crossRelations = relations.filter(
    (r) => r.type !== "subtopic" && (r.from === topic.id || r.to === topic.id),
  );
  const personalProgress = personal.progress.filter((p) => p.topic === topic.id && p.at);
  const personalNotes = personal.entries.filter((n) => n.topic === topic.id);

  return (
    <article className="dossier-page surface-light">
      <div className="dossier-container">
        <nav className="dossier-crumb" aria-label="Breadcrumb">
          <button type="button" className="dossier-back-btn" onClick={back}>
            <IconArrowLeft size={15} />
            <span>Back to map</span>
          </button>
          <span className="crumb-sep" aria-hidden="true">
            /
          </span>
          {path.map((n, i) => (
            <span key={n.id} className="crumb-item">
              {i > 0 && (
                <span className="crumb-sep" aria-hidden="true">
                  /
                </span>
              )}
              <button type="button" onClick={() => visit(n.id)}>
                {n.title}
              </button>
            </span>
          ))}
        </nav>

        <header className="dossier-hero">
          <div className="dossier-domain-tag">
            <span
              className="domain-marker"
              data-shape={domain.shape}
              style={{ "--domain-color": domain.color } as React.CSSProperties}
            />
            <span>{topic.category}</span>
          </div>

          <div className="dossier-title-row">
            <h1>{topic.title}</h1>
            <button
              type="button"
              className={`ui-btn-secondary bookmark-btn${bookmark ? " is-active" : ""}`}
              aria-pressed={bookmark}
              onClick={() => {
                try {
                  if (bookmark) localStorage.removeItem("bookmark/" + topic.id);
                  else localStorage.setItem("bookmark/" + topic.id, "1");
                  setBookmark(!bookmark);
                } catch {}
              }}
            >
              <IconBookmark size={15} filled={bookmark} />
              <span>{bookmark ? "Saved" : "Save"}</span>
            </button>
          </div>

          {topic.description && <p className="dossier-lead">{topic.description}</p>}

          <div className="dossier-meta-row">
            <span className="mono-meta">LEARNING STATUS · {statusOf(topic.id)}</span>
            {subtopics.length > 0 && (
              <span className="mono-meta">{subtopics.length} SUBTOPICS</span>
            )}
          </div>
        </header>

        {(topic.parent || subtopics.length > 0) && (
          <figure className="dossier-topology">
            <div className="dossier-topology-head"><span className="mono-meta">POSITION IN THE ATLAS</span><span className="mono-meta">{path.length - 1} / {subtopics.length} DIRECT BRANCHES</span></div>
            <svg viewBox="0 0 760 220" role="img" aria-label={`${topic.title} connected to ${topic.parent ? byId.get(topic.parent)?.title + " and " : ""}${subtopics.length} direct subtopics`}>
              {topic.parent && <g><path d="M 145 112 C 216 112, 213 112, 285 112" fill="none" stroke="#777b85" strokeWidth="1.3" /><circle cx="115" cy="112" r="4" fill="#797e88" /><text x="20" y="90" fill="#aeb0b6">{(byId.get(topic.parent)?.title ?? "Parent").slice(0, 22)}</text></g>}
              {subtopics.slice(0, 6).map((n, i, list) => {
                const y = 30 + (i + .5) * (160 / list.length);
                return <g key={n.id}><path d={`M 413 112 C 490 112, 500 ${y}, 558 ${y}`} fill="none" stroke={domain.color} strokeOpacity=".7" strokeWidth="1.2" /><circle cx="565" cy={y} r="3" fill={domain.color} /><text x="578" y={y + 4} fill="#dce0e6">{n.title.slice(0, 23)}</text></g>;
              })}
              <circle cx="350" cy="112" r="29" fill={domain.color} fillOpacity=".08" stroke={domain.color} strokeOpacity=".48" />
              <circle cx="350" cy="112" r="5" fill={domain.color} />
              <text x="350" y="162" textAnchor="middle" fill="#fff" fontWeight="600">{topic.title.slice(0, 32)}</text>
            </svg>
            <figcaption>Only recorded parent–subtopic relationships are shown. Open the map to explore the full network.</figcaption>
          </figure>
        )}

        {openLab && (topic.id === "projects-and-experimentation" || isSnowflakeLinked) && (
          <section className="dossier-section dossier-spotlight">
            <p className="mono-meta section-label">INTERACTIVE PROJECT</p>
            <h2>
              {topic.id === "projects-and-experimentation"
                ? "Explore computational projects"
                : "Snowflake Generator workspace"}
            </h2>
            <p>
              {topic.id === "projects-and-experimentation"
                ? "Open the Projects catalogue to interact with client-side mathematical instruments and inspect their technical provenance."
                : "Run mirror drawing, recursive fractal synthesis, and hexagonal diffusion growth interactively in the Projects studio."}
            </p>
            <div className="dossier-actions">
              {topic.id === "projects-and-experimentation" ? (
                <button
                  type="button"
                  className="ui-btn-primary"
                  onClick={() => openLab("/laboratory")}
                >
                  <span>Open Projects</span>
                  <IconArrowRight size={15} />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="ui-btn-primary"
                    onClick={() => openLab("/laboratory/snowflake")}
                  >
                    <span>Try simulation</span>
                    <IconArrowRight size={15} />
                  </button>
                  <button
                    type="button"
                    className="ui-btn-secondary"
                    onClick={() => openLab("/laboratory/snowflake/dossier")}
                  >
                    <span>How it works</span>
                  </button>
                  <button
                    type="button"
                    className="ui-btn-ghost"
                    onClick={() => openLab("/laboratory")}
                  >
                    <span>Browse Projects</span>
                  </button>
                </>
              )}
            </div>
          </section>
        )}

        {subtopics.length > 0 && (
          <section className="dossier-section" aria-labelledby="subtopics-heading">
            <p className="mono-meta section-label">TOPICS IN THIS AREA</p>
            <h2 id="subtopics-heading">Subtopics</h2>
            <div className="dossier-chip-grid">
              {subtopics.map((n) => (
                <button
                  type="button"
                  key={n.id}
                  className="dossier-chip"
                  onClick={() => visit(n.id)}
                >
                  <span>{n.title}</span>
                  <IconArrowRight size={14} />
                </button>
              ))}
            </div>
          </section>
        )}

        {competitive && (
          <section className="dossier-section" aria-labelledby="coding-activity-heading">
            <p className="mono-meta section-label">PLATFORM SNAPSHOTS</p>
            <h2 id="coding-activity-heading">Programming activity</h2>
            <div className="provider-grid">
              {stats.map(([name, s]) => (
                <div className="provider-card" key={name}>
                  <a
                    href={
                      name === "Codeforces"
                        ? "https://codeforces.com/profile/snyrxm"
                        : "https://leetcode.com/u/snyrxm/"
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="provider-title-link"
                  >
                    <span>
                      {name} / {s.handle}
                    </span>
                    <IconArrowUpRight size={15} />
                  </a>
                  <p className="provider-stat">
                    {s.solved !== undefined
                      ? `${s.solved} distinct solved problems`
                      : "Public totals unavailable"}
                    {s.submissions !== undefined ? ` · ${s.submissions} submissions` : ""}
                    {s.rating !== undefined ? ` · rating ${s.rating} / peak ${s.maxRating}` : ""}
                  </p>
                  {s.difficulty && (
                    <p className="provider-diff">
                      {Object.entries(s.difficulty)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(" · ")}
                    </p>
                  )}
                  <p className="mono-meta provider-foot">
                    {s.origin ?? "No imported snapshot"}
                    {s.syncedAt ? ` · synced ${s.syncedAt.slice(0, 16)}` : ""}
                    {s.error ? ` · unavailable (${s.error})` : ""}
                  </p>
                </div>
              ))}
            </div>
            <p className="dossier-note">
              Distinct problem totals count unique platform identifiers; repeated accepted
              submissions count once per platform.
            </p>
          </section>
        )}

        {events.some((e) => e.firstSolve) && (
          <details className="dossier-details">
            <summary>Recorded first solves ({solved.length})</summary>
            <div className="solve-log-list">
              {solved.map((e) => (
                <p key={e.platform + e.id} className="solve-log-row">
                  <a href={e.url} target="_blank" rel="noopener noreferrer">
                    {e.title} <IconArrowUpRight size={13} />
                  </a>
                  <span className="mono-meta">
                    {e.platform} · {e.at.slice(0, 10)}
                  </span>
                </p>
              ))}
            </div>
          </details>
        )}

        <Activity key={topic.id} id={topic.id} />

        {difficulties.size > 0 && (
          <section className="dossier-section">
            <p className="mono-meta section-label">RATING DISTRIBUTION</p>
            <h2>First solves by difficulty</h2>
            <div className="diff-pill-row">
              {[...difficulties].map(([r, n]) => (
                <div className="diff-pill" key={r}>
                  <strong>{r}</strong>
                  <span>{n} solved</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {!events.length &&
          (path.some((n) => n.id === "data-structures-and-algorithms") ||
            topic.id === "graph-algorithms") && (
            <section className="dossier-section">
              <p className="dossier-note">
                No dated practice records mapped directly to this topic in the current
                snapshots.
              </p>
              <button
                type="button"
                className="ui-btn-secondary"
                onClick={() => visit("competitive-programming")}
              >
                <span>Open Competitive Programming records</span>
                <IconArrowRight size={15} />
              </button>
            </section>
          )}

        {reading && (
          <section className="dossier-section" aria-labelledby="reading-heading">
            <p className="mono-meta section-label">
              RECOMMENDED FOR {reading.topic.title.toUpperCase()}
            </p>
            <h2 id="reading-heading">Reading &amp; practice</h2>
            <div className="reading-list">
              {reading.items.map((r) => (
                <div className="reading-item" key={r.id}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="reading-link"
                  >
                    <span>{r.title}</span>
                    <IconArrowUpRight size={15} />
                  </a>
                  <p className="reading-meta">
                    {r.author} · {r.type}
                    {"license" in r && r.license ? ` · ${r.license}` : ""}
                  </p>
                  <p className="reading-desc">{r.description}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {personalProgress.length > 0 && (
          <section className="dossier-section">
            <p className="mono-meta section-label">PROGRESS LOG</p>
            {personalProgress.map((p, i) => (
              <p key={i}>
                {p.at} · {p.status}
              </p>
            ))}
          </section>
        )}

        {personalNotes.map((n, i) => (
          <section className="dossier-section" key={i}>
            <p className="mono-meta section-label">{n.kind}</p>
            <h2>{n.title}</h2>
            {n.kind === "code" ? <pre className="dossier-code">{n.text}</pre> : <p>{n.text}</p>}
            {n.url && (
              <a href={n.url} target="_blank" rel="noopener noreferrer" className="ui-btn-ghost">
                <span>Open source</span>
                <IconArrowUpRight size={14} />
              </a>
            )}
          </section>
        ))}

        {crossRelations.length > 0 && (
          <section className="dossier-section" aria-labelledby="connections-heading">
            <p className="mono-meta section-label">KNOWLEDGE GRAPH EDGES</p>
            <h2 id="connections-heading">Related connections</h2>
            <div className="relation-list">
              {crossRelations.map((r, i) => (
                <div className="relation-row" key={i}>
                  <button
                    type="button"
                    className="dossier-inline-btn"
                    onClick={() => visit(r.from)}
                  >
                    {byId.get(r.from)?.title}
                  </button>
                  <span className="mono-meta relation-type">{r.type}</span>
                  <button
                    type="button"
                    className="dossier-inline-btn"
                    onClick={() => visit(r.to)}
                  >
                    {byId.get(r.to)?.title}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
