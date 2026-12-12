import { useState } from "react";
import { children, edges, nodes, roots } from "../core/data";
import { snapshots } from "../core/activity";
import { domainStyleFor } from "../core/domains";
import { Ascii, type Settings } from "../engines/Ascii";
import { Organism } from "../engines/Organism";
import {
  IconArrowDown,
  IconArrowRight,
  IconArrowUpRight,
} from "../components/Icons";

interface Props {
  settings: Settings;
  quality: string;
  image: HTMLImageElement | null;
  reduced: boolean;
  showDiagnostics: boolean;
  stats: string;
  onStats: (s: string) => void;
  onExplore: () => void;
  onOpenTopic: (id: string, view?: "graph" | "dossier") => void;
  onOpenLab: (path: string) => void;
}

const FEATURED_PLATES = [
  {
    id: "growth",
    label: "Grow crystal",
    title: "Diffusion Crystal",
    detail: "Reiter-inspired hexagonal cellular automaton · 1,510 steps",
    image: "/laboratory/snowflake/growth_stellar.webp",
  },
  {
    id: "procedural",
    label: "Generate",
    title: "Faceted Plate",
    detail: "Seeded recursive branching with tapered paired sub-arms",
    image: "/laboratory/snowflake/procedural_plate.webp",
  },
  {
    id: "draw",
    label: "Draw",
    title: "Hexagonal Ribbon",
    detail: "Fundamental-wedge mirror strokes folded across sixfold axes",
    image: "/laboratory/snowflake/mirror_drawing.webp",
  },
] as const;

export function HomePage({
  settings,
  quality,
  image,
  reduced,
  showDiagnostics,
  stats,
  onStats,
  onExplore,
  onOpenTopic,
  onOpenLab,
}: Props) {
  const [plateIdx, setPlateIdx] = useState(0);

  const activePlate = FEATURED_PLATES[plateIdx];
  const cf = snapshots.Codeforces;
  const lc = snapshots.LeetCode;
  const recentEvents = cf.events.filter((e) => e.firstSolve).slice(-5).reverse();
  const snapshotDay = (cf.syncedAt ?? cf.events.at(-1)?.at ?? "2026-12-01").slice(0, 10);
  const dayCounts = new Map<string, number>();
  cf.events.filter((e) => e.firstSolve).forEach((e) => {
    const key = e.at.slice(0, 10);
    dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
  });
  const calendar = Array.from({ length: 84 }, (_, i) => {
    const date = new Date(`${snapshotDay}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (83 - i));
    const key = date.toISOString().slice(0, 10);
    return { day: key, count: dayCounts.get(key) ?? 0 };
  });

  return (
    <div className="home-root">
      {/* 1. Opening Hero on Pure Black */}
      <section className="hero-section" aria-label="Introduction" data-hero-pointer>
        <div className="hero-stage" aria-hidden="true">
          {!image && (
            <Organism
              home={true}
              hidden={false}
              id={null}
              category="All"
              quality={quality}
              reducedMotion={reduced}
              settings={settings}
              onSelect={() => {}}
              onStats={onStats}
            />
          )}
          {image && (
            <Ascii
              settings={settings}
              image={image}
              leaving={false}
              onStats={onStats}
            />
          )}
        </div>

        <div className="hero-overlay">
          <div className="hero-copy">
            <p className="mono-meta hero-eyebrow">
              PERSONAL KNOWLEDGE ATLAS &amp; COMPUTATIONAL WORKS
            </p>
            <h1><span>Explore what</span><span className="spectral-word">I&rsquo;ve done.</span></h1>
            <p className="hero-lead">
              A living map of {nodes.length} mathematics and computing ideas,
              interactive crystal simulations, and verified coding activity.
            </p>

            <div className="hero-actions">
              <button
                type="button"
                className="ui-btn-primary"
                onClick={onExplore}
              >
                <span>Explore my work</span>
                <IconArrowRight size={16} />
              </button>
              <button
                type="button"
                className="ui-btn-secondary"
                onClick={() => onOpenLab("/laboratory")}
              >
                <span>Open Projects</span>
              </button>
            </div>
          </div>

          <div className="hero-bottom-bar">
            <a href="#featured-project" className="scroll-cue">
              <span>Scroll to explore</span>
              <IconArrowDown size={15} />
            </a>
            {showDiagnostics && stats && (
              <span className="mono-meta hero-diag">{stats}</span>
            )}
          </div>
        </div>
      </section>

      {/* 2. Featured Interactive Work — Light Editorial Inset */}
      <section
        id="featured-project"
        className="editorial-band surface-light"
        aria-labelledby="featured-heading"
      >
        <div className="container">
          <div className="editorial-feature">
            <div className="editorial-copy">
              <p className="mono-meta section-eyebrow">
                SELECTED WORK · INTERACTIVE SIMULATION
              </p>
              <h2 id="featured-heading">Snowflake Generator</h2>
              <p className="section-lead">
                Draw inside a six-fold symmetry wedge, synthesize recursive
                fractal dendrites from 32-bit seeds, or grow faceted ice
                crystals on a hexagonal diffusion grid inside the browser.
              </p>

              <div
                className="plate-switcher"
                role="tablist"
                aria-label="Snowflake simulation modes"
              >
                {FEATURED_PLATES.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={plateIdx === idx}
                    className={`plate-tab${plateIdx === idx ? " active" : ""}`}
                    onClick={() => setPlateIdx(idx)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="feature-actions">
                <button
                  type="button"
                  className="ui-btn-primary"
                  onClick={() => onOpenLab("/laboratory/snowflake")}
                >
                  <span>Try simulation</span>
                  <IconArrowRight size={16} />
                </button>
                <button
                  type="button"
                  className="ui-btn-secondary"
                  onClick={() => onOpenLab("/laboratory/snowflake/dossier")}
                >
                  <span>How it works</span>
                </button>
                <a
                  className="ui-btn-ghost"
                  href="https://github.com/snyrxm/snowflake"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Python source</span>
                  <IconArrowUpRight size={15} />
                </a>
              </div>
            </div>

            <figure className="featured-plate-card">
              <div className="featured-plate-media">
                <img
                  src={activePlate.image}
                  alt={`${activePlate.title} specimen`}
                  width={640}
                  height={640}
                  fetchPriority="high"
                />
              </div>
              <figcaption>
                <strong>{activePlate.title}</strong>
                <span>{activePlate.detail}</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 3. Knowledge Map Domain Overview — Pure Black */}
      <section
        className="editorial-band surface-dark"
        aria-labelledby="atlas-intro-heading"
      >
        <div className="container">
          <div className="section-header-split">
            <div>
              <p className="mono-meta section-eyebrow">
                KNOWLEDGE ARCHITECTURE · {nodes.length} TOPICS · {edges.length}{" "}
                CONNECTIONS
              </p>
              <h2 id="atlas-intro-heading">
                Five core disciplines, explored spatially.
              </h2>
            </div>
            <button
              type="button"
              className="ui-btn-secondary"
              onClick={onExplore}
            >
              <span>Open full Knowledge Map</span>
              <IconArrowRight size={16} />
            </button>
          </div>

          <div className="domain-rows">
            {roots.map((root) => {
              const style = domainStyleFor(root.category);
              const domainCount = nodes.filter(
                (n) => n.category === root.category,
              ).length;
              const subPreview = children(root.id)
                .slice(0, 3)
                .map((c) => c.title)
                .join(" · ");

              return (
                <button
                  type="button"
                  key={root.id}
                  className="domain-row"
                  onClick={() => onOpenTopic(root.id, "graph")}
                >
                  <span className="domain-row-identity">
                    <span
                      className="domain-marker"
                      data-shape={style.shape}
                      style={{ "--domain-color": style.color } as React.CSSProperties}
                    />
                    <span className="domain-row-title">{root.title}</span>
                  </span>
                  <span className="domain-row-summary">
                    {subPreview || root.description}
                  </span>
                  <span className="mono-meta domain-row-count">
                    {domainCount} topics
                  </span>
                  <IconArrowRight size={16} className="domain-row-arrow" />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Verified Coding Records — Soft Light Neutral */}
      <section
        className="editorial-band surface-light-subtle"
        aria-labelledby="activity-snapshot-heading"
      >
        <div className="container">
          <div className="activity-preview-grid">
            <div>
              <p className="mono-meta section-eyebrow">
                VERIFIED SNAPSHOT ARCHIVE
              </p>
              <h2 id="activity-snapshot-heading">
                Recorded competitive programming activity
              </h2>
              <p className="section-lead">
                Only timestamped submissions retrieved from public platform
                snapshots appear here. No synthetic streaks or unverified
                totals are generated.
              </p>
              <div className="activity-stat-row">
                <div className="activity-stat">
                  <span className="stat-num">{cf.solved ?? 0}</span>
                  <span className="stat-label">Codeforces solved</span>
                </div>
                <div className="activity-stat">
                  <span className="stat-num">{cf.submissions ?? 0}</span>
                  <span className="stat-label">Submissions recorded</span>
                </div>
                <div className="activity-stat">
                  <span className="stat-num">{cf.rating ?? "—"}</span>
                  <span className="stat-label">Current rating</span>
                </div>
              </div>
              <p className="snapshot-footnote">
                Codeforces snapshot (`{cf.handle}`, coverage from{" "}
                {cf.coverageStart?.slice(0, 10) ?? "—"}). LeetCode public
                totals remain unavailable without manual snapshot import (
                {lc.error ?? "not imported"}).
              </p>
              <button
                type="button"
                className="ui-btn-primary"
                onClick={() => onOpenTopic("competitive-programming", "dossier")}
              >
                <span>Inspect programming records</span>
                <IconArrowRight size={16} />
              </button>
            </div>

            <div className="recent-solves-list">
              <div className="activity-calendar-block">
                <p className="mono-meta recent-heading">RECORDED FIRST SOLVES / 12 WEEKS</p>
                <div className="activity-calendar" role="img" aria-label={`Daily first solves in the verified Codeforces snapshot for 12 weeks ending ${snapshotDay}`}>
                  {calendar.map(({ day, count }) => <span key={day} className="activity-day" data-count={Math.min(count, 4)} title={`${day}: ${count} recorded first ${count === 1 ? "solve" : "solves"}`} />)}
                </div>
                <p className="activity-calendar-foot">Days without recorded first solves remain unfilled. Snapshot through {snapshotDay}.</p>
              </div>
              <p className="mono-meta recent-heading">RECENT RECORDED SOLVES</p>
              <ul>
                {recentEvents.map((ev) => (
                  <li key={ev.id}>
                    <a
                      href={ev.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="recent-solve-link"
                    >
                      <span>{ev.title}</span>
                      <span className="mono-meta">
                        {ev.at.slice(0, 10)} · {ev.difficulty ?? "—"} ↗
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Simple Editorial Footer */}
      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <span className="wordmark-static">manas</span>
            <span className="footer-note">
              Computational works &amp; structured knowledge notes
            </span>
          </div>
          <nav className="footer-links" aria-label="Footer navigation">
            <button type="button" onClick={onExplore}>
              Explore
            </button>
            <button type="button" onClick={() => onOpenLab("/laboratory")}>
              Projects
            </button>
            <a
              href="https://github.com/snyrxm/snowflake"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub ↗
            </a>
            <a
              href="https://codeforces.com/profile/snyrxm"
              target="_blank"
              rel="noopener noreferrer"
            >
              Codeforces ↗
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
