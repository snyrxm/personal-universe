# Phase 4.5A — Visual Redesign Handoff (Antigravity → Codex)

**Branch:** `feature/visual-redesign` (branched from `feature/laboratory` @ `18bede7`)  
**Status:** Visual redesign complete and verified in Chromium; production (`main` @ `v0.3.2`) and `dev` (`d5d382d`) remain untouched.  
**Note on `AGENTS.md`:** Existing `AGENTS.md` rules regarding green palette / preserving `Organism.tsx` jellyfish silhouettes are intentionally superseded on `feature/visual-redesign` by Phase 4.5A user direction; mathematical datasets (`topics.json`, `relations.json`, `resources.json`, `codeforces.json`) and Snowflake simulation math remain unchanged.

---

## 1. Visual Design System Summary

See [`docs/design/design-system.md`](design-system.md) and [`docs/design/visual-redesign-audit.md`](visual-redesign-audit.md).
- **Neutral Polarity:** Pure black `#000000`, `#101010`, `#181818` dark surfaces for computational workspaces and `#FFFFFF` / `#F5F5F5` light surfaces for reading dossiers and editorial spotlight sections.
- **Typography:** Self-hosted `Geist Variable` (`@fontsource-variable/geist`, OFL-1.1) across all prose, headings, nav, and controls; `JetBrains Mono Variable` (`@fontsource-variable/jetbrains-mono`, OFL-1.1) strictly for code, ASCII art, math equations, seeds, and diagnostics.
- **Brand & Navigation:** Lowercase `manas` wordmark (zero asterisk symbol), `Home | Explore | Projects`, compact Settings icon trigger, and slide-down mobile nav drawer (`<= 768px`).
- **Domain Colors + Shape Markers (`src/core/domains.ts`):**
  - `Computer Science` — `#78B8F5` (`circle`)
  - `Mathematics and Statistics` — `#DDB870` (`diamond`)
  - `Programming and Tools` — `#ED907C` (`square`)
  - `Competitive Programming` — `#76CDA4` (`ring`)
  - `Projects and Experimentation` — `#BC91EC` (`hex`)

---

## 2. Modified & Added Files

- **Added:**
  - `docs/design/visual-redesign-audit.md`, `docs/design/design-system.md`, `docs/design/visual-redesign-handoff.md`
  - `src/core/domains.ts` — domain colors, normalized WebGL RGB vectors, short names, and accessible shape keys
  - `src/components/Icons.tsx` — unified single-stroke SVG icon set
  - `src/components/SiteHeader.tsx` — `manas` wordmark, `Home / Explore / Projects`, Settings button, accessible mobile menu drawer
  - `src/components/SettingsDrawer.tsx` — Preferences drawer (Quality, Graph labels, Animation toggle, Diagnostics opt-in default-OFF, Particle advanced settings, Image-to-ASCII studio)
  - `src/features/HomePage.tsx` — scrollable multi-band editorial homepage (`Explore what I've done.`, Snowflake interactive showcase, 5-domain overview, verified Codeforces snapshot, minimal footer)
  - `src/features/ExploreView.tsx` — left contextual drawer + non-overlapping bottom-left minimap rail, top-right Search / Related / Map legend tools, bottom-right Zoom/Fit camera bar, mobile bottom expandable sheet
  - `src/styles/tokens.css` — design tokens, light/dark polarity helpers, accessible button hierarchy
- **Updated:**
  - `package.json`, `pnpm-lock.yaml` — added self-hosted `@fontsource-variable/geist` and `@fontsource-variable/jetbrains-mono`
  - `index.html` — page title + blank `data:,` icon link suppressing Chromium `/favicon.ico` 404 console error
  - `src/main.tsx`, `src/style.css` — scrollable shell, `/projects` route alias normalization to `/laboratory`, removal of always-visible technical footer
  - `src/engines/anatomy.ts` — replaced jellyfish `mantle()` domes with 3D domain clusters (`domainHub`, `clusterCenter`, `clusterSample`) and inner-child / outer-neighbor topic shells
  - `src/engines/Organism.tsx` — per-particle RGB domain color attributes, project halo orbital rings, vertex-colored neural splines, hover screen-space node detection + cursor feedback, drift pause during drag/hover, `.nodeLabel` domain markers with `.nodeLabel[hidden]` fix, imperative camera controls (`zoomIn`, `zoomOut`, `fitMap`)
  - `src/engines/LivingMap.tsx` — replaced parametric jellyfish SVG with real node/edge coordinates projected from `anchors()`, domain color dots, focus ring, `Fit map` / parent return / topic jumper
  - `src/engines/Ascii.tsx` — aligned monochrome `#f5f5f5` rendering and multi-domain spectral tinting
  - `src/features/Dossier.tsx`, `src/features/Activity.tsx` — redesigned onto high-contrast `#FFFFFF` reading paper without `150px` left gutter or overlapping minimap
  - `src/laboratory/Laboratory.tsx`, `ProjectPage.tsx`, `ProjectDossier.tsx`, `GallerySection.tsx`, `SourceDistribution.tsx`, `ErrorBoundary.tsx`, `LaboratoryRouter.tsx`, `laboratory.css` — public editorial Projects showcase, studio workspace header, light Scientific Dossier (`How it works`)
  - `src/laboratory/snowflake/SnowflakeSimulator.tsx`, `simulator.css`, `types.ts` — studio overhaul (`Draw`, `Generate`, `Grow crystal`), live vector preset thumbnails (`PresetMiniSvg`), real growth specimen thumbnails, top-level Start/Randomize/Export placement, collapsible `Advanced settings`, Fullscreen workspace mode, hidden diagnostics unless enabled, and one-click gallery specimen replay (`specimenRequest`)

---

## 3. Graph & Minimap Status: Completed Visual Work vs Pending Codex Engineering

### Completed in Phase 4.5A (Visual Layer)
- Replaced green jellyfish bells on `/` and `/universe` / `/knowledge/:id` with vibrant 5-domain 3D clusters and spherical node hubs + connecting colored splines.
- Highlighted project nodes (`snowflake-generator`, `projects-and-experimentation`, `simulations`, `generative-art`) with distinct outer orbital halo rings.
- Reduced ambient particle muddiness so graph edges and selected hubs stand out cleanly; centered `.nodeLabel` text with domain shape/color badges and fixed CSS `[hidden]` override bug.
- Added screen-space pointer hover highlight, pointer cursor feedback, idle wave pause while dragging/hovering, and real zoom/fit button bindings via `OrganismCameraActions`.
- Replaced the fake wireframe jellyfish minimap SVG with real neighborhood/global SVG coordinate projections (`LivingMap`).

### Pending Engineering Tasks for Codex (Phase 4.5B / Future)
1. **Persistent Global 260-Node Topology:** Currently `Organism.tsx` still swaps `neighborhood(mode)` buffers inside `layout()` when `id` changes, meaning unselected branches leave the scene instead of staying visible as dimmed outer context. Codex should maintain all `260` nodes and edges persistently in the scene buffer, moving only camera target/eye (`OrbitControls`) toward the selected topic while dimming unrelated neighborhoods smoothly.
2. **True Synchronized Global Minimap & Viewport Rectangle:** `LivingMap` currently projects active `anchors(id)` rather than a live 2D projection of the full 260-node space with a dynamically panning/scaling camera viewport frame tied to `OrbitControls`.
3. **True 3D Mesh / Instanced Node Raycasting & World-Space Hit Testing:** Replace the 2D screen-space `26px` proximity check in `Organism.tsx` with proper `THREE.Raycaster` / instanced-sphere hit detection + clean `drag vs click` threshold across overlapping depth layers.
4. **Semantic Zoom & Camera-Aware Label Placement:** Reveal subtopics progressively as camera distance crosses depth thresholds and preserve exact Orbit poses across browser `popstate` transitions.
5. **Label Collision Refinement:** Move multi-pass 2D label packing into projected spatial quadtrees / spring forces once all 260 persistent nodes coexist in the frustum.

---

## 4. Simulator Changes & Public Contract

Preserved all Python-ported simulation math, MT19937 randomness, hexagonal CA growth rules, Web Worker batching (`<= 60` steps, 1 request in flight), parameter validation, PNG/SVG export logic, and `38` reference tests unchanged.
- **Backward-compatible `SnowflakeSimulatorProps` extension (`src/laboratory/snowflake/types.ts`):**
  ```ts
  export interface SpecimenRequest {
    id: string;
    nonce: number;
    specimen: Specimen;
    note?: string;
  }

  export interface SnowflakeSimulatorProps {
    initialMode?: Mode;
    className?: string;
    showDiagnostics?: boolean;
    specimenRequest?: SpecimenRequest | null;
  }
  ```
- Existing callers passing `{ initialMode, className }` continue working without modification.
- `GallerySection` + `ProjectPage` pass `specimenRequest` cleanly to load verified `.json` specimens (`parseSpecimen`) straight into the live workspace while explicitly disclosing NumPy PCG64 vs MT19937 divergence on `Wild Fern`.

---

## 5. Future Data Architecture & Personal Studio Preparation

- Kept all content sources cleanly decoupled (`topics.json`, `relations.json`, `resources.json`, `codeforces.json`, `personal.json`).
- Domain palette (`DOMAIN_STYLES` in `src/core/domains.ts`) provides shared color + shape identity across the future Personal Studio timeline views, radial chronological wheels, learning heatmaps, and node activity luminance modulation (`topicSignal`).
- When Codex introduces Personal Studio & historical snapshots:
  - Keep read/write Studio routes strictly authenticated or local-only build inputs—never ship mutable admin panels inside public `dist/`.
  - Reuse `.surface-light` / `.surface-dark` tokens, `--domain-*` attributes, and `Activity.tsx`'s honest missing-coverage encoding (`unknown` dashed outline vs `0` neutral vs `1..3` green activity).

---

## 6. Performance, Accessibility & Known Defects

- **Bundle sizes (`dist/assets/`):** entry JS `863.65 kB` (`gzip: 232.37 kB`, +9.56 kB gzip including self-hosted font CSS & light dossiers; `SnowflakeSimulator` `36.80 kB`, `LaboratoryRouter` `40.97 kB`, `growth.worker` `12.13 kB`). Home initial load (`y = 0`) loads zero Laboratory, Snowflake, Worker, or WebP assets; the featured WebP plate loads lazily via `IntersectionObserver` only when scrolled into view. Main bundle optimization (Three.js code splitting) remains scheduled for Phase 9.
- **Accessibility:** WCAG AA dark/light contrast, `Geist` `16px` readable body, visible `:focus-visible` rings, `Esc` closing for mobile menu drawer / Settings drawer / Explore popovers / Gallery dialog, `>= 44px` touch targets on primary actions, and strict `prefers-reduced-motion` compliance (growth stays paused at step `0`, particle ripple disabled).
- **Untested Browsers & Hardware:** Verified in macOS headless Google Chrome across `1920`, `1440`, `1280`, `1024`, `780`, `390` viewports and `125%–200%` zoom (`scrollWidth === innerWidth`). Safari, Firefox, and physical mobile hardware remain untested.
