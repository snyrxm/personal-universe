import {OwnerActivity} from "./OwnerActivity";
import { useEffect, useRef, useState } from "react";
import { IconClose, IconMenu, IconSettings } from "./Icons";

export type AppView = "home" | "graph" | "dossier" | "lab";

interface Props {
  view: AppView;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  onNavigateHome: () => void;
  onNavigateExplore: () => void;
  onNavigateProjects: () => void;
  lightSurface?: boolean;
}

export function SiteHeader({
  view,
  settingsOpen,
  onToggleSettings,
  onNavigateHome,
  onNavigateExplore,
  onNavigateProjects,
  lightSurface = false,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [view]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const go = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <header className={`site-header${lightSurface ? " is-light" : ""}`}>
      <div className="site-header-inner">
        <button
          type="button"
          className="wordmark"
          onClick={() => go(onNavigateHome)}
          aria-label="manas — return to home"
        >
          manas
        </button>

        <OwnerActivity login />
        <nav className="desktop-nav" aria-label="Primary navigation">
          <button
            type="button"
            aria-current={view === "home" ? "page" : undefined}
            onClick={onNavigateHome}
          >
            Home
          </button>
          <button
            type="button"
            aria-current={view === "graph" || view === "dossier" ? "page" : undefined}
            onClick={onNavigateExplore}
          >
            Explore
          </button>
          <button
            type="button"
            aria-current={view === "lab" ? "page" : undefined}
            onClick={onNavigateProjects}
          >
            Projects
          </button>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="ui-icon-btn header-settings-btn"
            aria-label="Preferences"
            title="Preferences"
            aria-expanded={settingsOpen}
            onClick={onToggleSettings}
          >
            <IconSettings size={17} />
          </button>

          <button
            ref={menuBtnRef}
            type="button"
            className="mobile-menu-btn"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <IconClose size={18} /> : <IconMenu size={18} />}
            <span>{menuOpen ? "Close" : "Menu"}</span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          className="mobile-nav-drawer"
          role="dialog"
          aria-label="Navigation menu"
        >
          <nav className="mobile-nav-list">
            <button
              type="button"
              aria-current={view === "home" ? "page" : undefined}
              onClick={() => go(onNavigateHome)}
            >
              <span>Home</span>
              <span className="mobile-nav-hint">Overview &amp; work</span>
            </button>
            <button
              type="button"
              aria-current={view === "graph" || view === "dossier" ? "page" : undefined}
              onClick={() => go(onNavigateExplore)}
            >
              <span>Explore</span>
              <span className="mobile-nav-hint">Interactive knowledge map</span>
            </button>
            <button
              type="button"
              aria-current={view === "lab" ? "page" : undefined}
              onClick={() => go(onNavigateProjects)}
            >
              <span>Projects</span>
              <span className="mobile-nav-hint">Snowflake &amp; experiments</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
