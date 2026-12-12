import { useEffect, useRef, useState } from "react";
import { ancestry, categories, children, neighbors, nodes } from "../core/data";
import { statusOf } from "../core/activity";
import { DOMAIN_STYLES, domainStyleFor } from "../core/domains";
import type { Settings } from "../engines/Ascii";
import { LivingMap } from "../engines/LivingMap";
import { Organism, type OrganismCameraActions } from "../engines/Organism";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconChevronDown,
  IconClose,
  IconFit,
  IconLegend,
  IconNetwork,
  IconSearch,
  IconZoomIn,
  IconZoomOut,
} from "../components/Icons";

interface Props {
  selected: string | null;
  category: string;
  setCategory: (c: string) => void;
  quality: string;
  settings: Settings;
  reduced: boolean;
  showDiagnostics: boolean;
  stats: string;
  onStats: (s: string) => void;
  onSelect: (id: string | null) => void;
  onOpenDossier: (id: string) => void;
  onOpenLab: (path: string) => void;
  cameraRef?: React.MutableRefObject<OrganismCameraActions | null>;
}

export function ExploreView({
  selected,
  category,
  setCategory,
  quality,
  settings,
  reduced,
  showDiagnostics,
  stats,
  onStats,
  onSelect,
  onOpenDossier,
  onOpenLab,
  cameraRef,
}: Props) {
  const internalCamRef = useRef<OrganismCameraActions | null>(null);
  const activeCamRef = cameraRef ?? internalCamRef;

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [relatedOpen, setRelatedOpen] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const node = selected ? nodes.find((n) => n.id === selected) ?? null : null;
  const domainStyle = domainStyleFor(node?.category);
  const chain = node ? ancestry(node.id) : [];
  const childTopics = node ? children(node.id) : [];
  const neighborTopics = node ? neighbors(node.id) : [];
  const isSnowflake = node?.id === "snowflake-generator";
  const isProjectsRoot = node?.id === "projects-and-experimentation";

  useEffect(() => {
    setRelatedOpen(false);
    setMobileExpanded(false);
  }, [selected]);

  useEffect(() => {
    if (searchOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setRelatedOpen(false);
        setLegendOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredTopics = nodes.filter(
    (n) =>
      (category === "All" || n.category === category) &&
      n.title.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="explore-shell">
      {/* Interactive 3D Knowledge Network */}
      <div className="explore-stage">
        <Organism
          home={false}
          hidden={false}
          id={node?.id ?? null}
          category={category}
          quality={quality}
          reducedMotion={reduced}
          settings={settings}
          onSelect={(id) => onSelect(id)}
          onHover={setHoveredId}
          onStats={onStats}
          controlsRef={activeCamRef}
        />
      </div>

      {/* Top-Right Utility Controls */}
      <div className="explore-toolbar" role="toolbar" aria-label="Map tools">
        <button
          type="button"
          className="toolbar-btn"
          aria-expanded={searchOpen}
          onClick={() => {
            setSearchOpen((v) => !v);
            setRelatedOpen(false);
            setLegendOpen(false);
          }}
        >
          <IconSearch size={15} />
          <span>Search</span>
        </button>

        {node && (
          <button
            type="button"
            className="toolbar-btn"
            aria-expanded={relatedOpen}
            onClick={() => {
              setRelatedOpen((v) => !v);
              setSearchOpen(false);
              setLegendOpen(false);
            }}
          >
            <IconNetwork size={15} />
            <span>Related topics</span>
          </button>
        )}

        <button
          type="button"
          className="toolbar-btn"
          aria-expanded={legendOpen}
          onClick={() => {
            setLegendOpen((v) => !v);
            setSearchOpen(false);
            setRelatedOpen(false);
          }}
        >
          <IconLegend size={15} />
          <span>Map legend</span>
        </button>
      </div>

      {/* Left Rail: Topic Context + Non-overlapping Minimap */}
      <div className="explore-left-rail">
        <section
          className={`explore-panel${mobileExpanded ? " is-expanded" : ""}`}
          aria-label="Selected topic details"
        >
        <div className="explore-panel-mobile-bar">
          <div className="panel-mobile-title">
            {node && (
              <span
                className="domain-marker"
                data-shape={domainStyle.shape}
                style={{ "--domain-color": domainStyle.color } as React.CSSProperties}
              />
            )}
            <strong>{node ? node.title : "Knowledge Map"}</strong>
          </div>
          <div className="panel-mobile-actions">
            {node && (
              <button
                type="button"
                className="ui-btn-primary panel-compact-cta"
                onClick={() =>
                  isSnowflake
                    ? onOpenLab("/laboratory/snowflake")
                    : isProjectsRoot
                      ? onOpenLab("/laboratory")
                      : onOpenDossier(node.id)
                }
              >
                {isSnowflake
                  ? "Try simulation"
                  : isProjectsRoot
                    ? "View projects"
                    : "Learn more"}
              </button>
            )}
            <button
              type="button"
              className="ui-icon-btn"
              aria-expanded={mobileExpanded}
              aria-label={mobileExpanded ? "Collapse topic panel" : "Expand topic panel"}
              onClick={() => setMobileExpanded((v) => !v)}
            >
              <IconChevronDown
                size={16}
                className={mobileExpanded ? "rotate-180" : undefined}
              />
            </button>
          </div>
        </div>

        <div className="explore-panel-content">
          <nav className="panel-crumb" aria-label="Topic path">
            <button type="button" onClick={() => onSelect(null)}>
              Explore
            </button>
            {chain.map((item) => (
              <span key={item.id} className="crumb-seg">
                <span aria-hidden="true">/</span>
                <button type="button" onClick={() => onSelect(item.id)}>
                  {item.title}
                </button>
              </span>
            ))}
          </nav>

          {node ? (
            <>
              <div className="panel-domain-badge">
                <span
                  className="domain-marker"
                  data-shape={domainStyle.shape}
                  style={{ "--domain-color": domainStyle.color } as React.CSSProperties}
                />
                <span>{node.category}</span>
              </div>

              <h1 className="panel-title">{node.title}</h1>
              <p className="panel-desc">{node.description}</p>

              <p className="mono-meta panel-counts">
                {childTopics.length} subtopics · {neighborTopics.length} connections ·{" "}
                {statusOf(node.id)}
              </p>

              {isSnowflake && (
                <div className="panel-preview-card">
                  <img
                    src="/laboratory/snowflake/growth_stellar.webp"
                    alt="Snowflake Generator stellar crystal preview"
                    width={320}
                    height={320}
                  />
                </div>
              )}

              <div className="panel-cta-stack">
                {isSnowflake ? (
                  <>
                    <button
                      type="button"
                      className="ui-btn-primary"
                      onClick={() => onOpenLab("/laboratory/snowflake")}
                    >
                      <span>Try simulation</span>
                      <IconArrowRight size={15} />
                    </button>
                    <div className="panel-cta-row">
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
                        rel="noreferrer"
                      >
                        <span>Source</span>
                        <IconArrowUpRight size={14} />
                      </a>
                    </div>
                  </>
                ) : isProjectsRoot ? (
                  <>
                    <button
                      type="button"
                      className="ui-btn-primary"
                      onClick={() => onOpenLab("/laboratory")}
                    >
                      <span>View projects</span>
                      <IconArrowRight size={15} />
                    </button>
                    <button
                      type="button"
                      className="ui-btn-secondary"
                      onClick={() => onOpenDossier(node.id)}
                    >
                      <span>Learn more</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="ui-btn-primary"
                    onClick={() => onOpenDossier(node.id)}
                  >
                    <span>Learn more</span>
                    <IconArrowRight size={15} />
                  </button>
                )}
              </div>

              {neighborTopics.length > 0 && (
                <div className="panel-quick-links">
                  <p className="mono-meta">NEARBY CONCEPTS</p>
                  <div className="panel-chip-list">
                    {neighborTopics.slice(0, 4).map((n) => (
                      <button
                        type="button"
                        key={n.id}
                        className="panel-chip"
                        onClick={() => onSelect(n.id)}
                      >
                        {n.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="mono-meta panel-counts">
                GLOBAL NETWORK · {nodes.length} TOPICS
              </p>
              <h1 className="panel-title">Knowledge Map</h1>
              <p className="panel-desc">
                Select any discipline hub to focus its structure, or orbit and
                zoom across the five core domains.
              </p>

              <div className="panel-domain-pills" role="list" aria-label="Knowledge disciplines">
                {DOMAIN_STYLES.map((d) => (
                  <button
                    type="button"
                    key={d.rootId}
                    className="panel-domain-btn"
                    onClick={() => onSelect(d.rootId)}
                  >
                    <span
                      className="domain-marker"
                      data-shape={d.shape}
                      style={{ "--domain-color": d.color } as React.CSSProperties}
                    />
                    <span>{d.category}</span>
                    <IconArrowRight size={14} className="domain-btn-arrow" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        </section>

        <div className="explore-minimap-dock">
          <LivingMap
            id={node?.id ?? null}
            hoveredId={hoveredId}
            visit={(next) => onSelect(next)}
            onFitMap={() => activeCamRef.current?.fitMap()}
          />
        </div>
      </div>

      {/* Search & Filter Drawer */}
      {searchOpen && (
        <aside className="explore-popover search-popover" aria-label="Search knowledge topics">
          <div className="popover-head">
            <p className="mono-meta">SEARCH INDEX · {nodes.length} TOPICS</p>
            <button
              type="button"
              className="ui-icon-btn"
              aria-label="Close search"
              onClick={() => setSearchOpen(false)}
            >
              <IconClose size={15} />
            </button>
          </div>
          <input
            ref={searchInputRef}
            aria-label="Search topics"
            className="popover-input"
            placeholder="Filter topics by title…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            aria-label="Discipline filter"
            className="popover-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="All">All disciplines</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="popover-list">
            {filteredTopics.length === 0 ? (
              <p className="popover-empty">No matching topics.</p>
            ) : (
              filteredTopics.map((n) => {
                const ds = domainStyleFor(n.category);
                return (
                  <button
                    type="button"
                    key={n.id}
                    className={`popover-item${selected === n.id ? " is-selected" : ""}`}
                    onClick={() => {
                      onSelect(n.id);
                      setSearchOpen(false);
                    }}
                  >
                    <span className="popover-item-left">
                      <span
                        className="domain-marker"
                        data-shape={ds.shape}
                        style={{ "--domain-color": ds.color } as React.CSSProperties}
                      />
                      <span>{n.title}</span>
                    </span>
                    <IconArrowRight size={14} />
                  </button>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* Related Topics Drawer */}
      {relatedOpen && node && (
        <aside className="explore-popover" aria-label="Connected topics">
          <div className="popover-head">
            <p className="mono-meta">CONNECTED TO {node.title.toUpperCase()}</p>
            <button
              type="button"
              className="ui-icon-btn"
              aria-label="Close related topics"
              onClick={() => setRelatedOpen(false)}
            >
              <IconClose size={15} />
            </button>
          </div>
          <div className="popover-list">
            {neighborTopics.map((n) => {
              const ds = domainStyleFor(n.category);
              return (
                <button
                  type="button"
                  key={n.id}
                  className="popover-item"
                  onClick={() => {
                    onSelect(n.id);
                    setRelatedOpen(false);
                  }}
                >
                  <span className="popover-item-left">
                    <span
                      className="domain-marker"
                      data-shape={ds.shape}
                      style={{ "--domain-color": ds.color } as React.CSSProperties}
                    />
                    <span>{n.title}</span>
                  </span>
                  <IconArrowRight size={14} />
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Map Legend Popover */}
      {legendOpen && (
        <aside className="explore-popover legend-popover" aria-label="Map legend">
          <div className="popover-head">
            <p className="mono-meta">MAP LEGEND</p>
            <button
              type="button"
              className="ui-icon-btn"
              aria-label="Close legend"
              onClick={() => setLegendOpen(false)}
            >
              <IconClose size={15} />
            </button>
          </div>
          <div className="legend-group">
            <p className="legend-sub">Disciplines</p>
            {DOMAIN_STYLES.map((d) => (
              <div className="legend-row" key={d.category}>
                <span
                  className="domain-marker"
                  data-shape={d.shape}
                  style={{ "--domain-color": d.color } as React.CSSProperties}
                />
                <span>{d.category}</span>
              </div>
            ))}
          </div>
          <div className="legend-group">
            <p className="legend-sub">Node markers &amp; activity</p>
            <p className="legend-copy">
              Focused topics expand into local child and neighbor clusters.
              Orbital rings mark active selections and interactive project hubs;
              brighter points reflect verified practice activity.
            </p>
          </div>
        </aside>
      )}

      {/* Bottom-Right Camera Controls */}
      <div className="explore-camera-dock">
        {showDiagnostics && stats && (
          <span className="mono-meta explore-diag" role="status">
            {stats}
          </span>
        )}
        <div className="camera-btn-group" role="group" aria-label="Camera controls">
          <button
            type="button"
            className="camera-btn"
            aria-label="Zoom in"
            title="Zoom in"
            onClick={() => activeCamRef.current?.zoomIn()}
          >
            <IconZoomIn size={16} />
          </button>
          <button
            type="button"
            className="camera-btn"
            aria-label="Zoom out"
            title="Zoom out"
            onClick={() => activeCamRef.current?.zoomOut()}
          >
            <IconZoomOut size={16} />
          </button>
          <button
            type="button"
            className="camera-btn camera-btn-label"
            title="Fit map"
            onClick={() => {
              if (node && !userInteractedHint(selected)) {
                activeCamRef.current?.fitMap();
              } else {
                activeCamRef.current?.fitMap();
              }
            }}
          >
            <IconFit size={15} />
            <span>Fit map</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function userInteractedHint(selected: string | null) {
  return Boolean(selected);
}
