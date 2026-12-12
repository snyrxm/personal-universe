# Phase 4.5A — Pre-Implementation Visual & UX Audit

**Audited deployment:** `https://feature-laboratory.snyrxm.pages.dev/` (commit `18bede7` on `feature/laboratory`)  
**Branch:** `feature/visual-redesign` (sibling worktree)  
**Governing references inspected:**  
- Live site [`mindcorpus.org`](https://mindcorpus.org/) (desktop & mobile)  
- Extracted keyframes from `Screen Recording 2026-12-11 at 16.42.31.mov` (`173.5s`) and `Screen Recording 2026-12-11 at 16.48.19.mov` (`156.6s`)  
- Contact sheets (`media_1797036268031_35cc9f68.jpg`, `media_1797036272075_4b5846cd.jpg`)  
- 18 BEFORE baseline captures of the current website across desktop (`1440×900`) and mobile (`390×844`)

---

## 1. Visual Identity & Color Audit

1. **Pervasive Dark-Green Monochromatic Wash (`style.css`, `laboratory.css`, `Organism.tsx`):**  
   Every primary surface (`#030504`, `#040907`, `#080c09`, `#0e1817`), border (`#29382e`, `#33443a`), text tint (`#d6dfd8`, `#a2b5a8`, `#77877d`), particle hue (`mix(vec3(.24,.42,.37), vec3(.94,.95,.83), ...)`), and CSS highlight (`#91c9a2`, `#b8e8c5`) uses green-shifted values. Combined with faint scanlines (`.stage::after`), the site reads like an older green phosphor terminal rather than a contemporary computational art and knowledge site.
2. **Low-Contrast Micro-Text & Borders:**  
   Muted labels such as `.artlabel` (`#6f8275`, `9px`), `footer` (`#77877d`, `9px`), `.topiclist span` (`#486c55`), and `.lab-ascii-rule` (`#4f6963`) sit well below comfortable WCAG AA legibility on near-black backgrounds.
3. **Lack of Color Encoding in the Knowledge Map:**  
   All five knowledge domains (`Computer Science`, `Mathematics and Statistics`, `Programming and Tools`, `Competitive Programming`, `Projects and Experimentation`) render in identical pale sage/cream particles and wires (`0x9bb8a4`), losing immediate categorical distinction.

---

## 2. Typography & Copy Hierarchy Audit

1. **Dated Serif + Monospace Pairing Everywhere:**  
   `body` sets `'SFMono-Regular', Consolas, monospace` at `12px` for ordinary prose, navigation, buttons, and descriptions, while headings use `Georgia, serif` with aggressive negative tracking (`-0.065em` on hero `h1`, `-0.045em` on `.atlasTitle h2` and `.paper h1`) and `line-height: 0.89`. Tight serif tracking collides characters cleanly (e.g., `r` into `a`/`o`, `d` into `s`), and monospace paragraphs slow long-form reading.
2. **Unintuitive Engineering Jargon in Primary Chrome:**  
   - Header wordmark displays an AI-like asterisk symbol (`✳`) beside `Manas Shrivastava`.  
   - Navigation uses `Field`, `Atlas`, `Laboratory`, `Settings` (making renderer tweaks an equal top-level destination).  
   - Homepage hero leads with `Neural organism` and `Explore the organism ↗`.  
   - Graph and dossier UI expose internal terms (`Read dossier`, `Global view`, `Signal legend`, `92,000 samples · 16.7 ms/frame`, `3.1 ms render · 16.2 ms worker batch`) by default to every visitor.

---

## 3. Layout, Scrolling & Composition Audit

1. **Scroll-Locked Landing Page (`main { height: 100svh; overflow: hidden }`):**  
   The homepage fits strictly inside one viewport (`window.scrollY === 0` even after wheel input). There is no project showcase, knowledge-map introduction, verified Codeforces activity preview, or scroll progression below the fold.
2. **Absolute Viewport Boxing & Overlay Collisions (`style.css`):**  
   The app relies on stacked `position: absolute` regions (`.stage`, `.intro`, `.atlasTitle`, `.topics`, `.connections`, `.signalLegend`, `.livingMap`, `.settings`). Under `125%–200%` browser zoom or mid-width viewports (`780–1024px`), overlays crowd each other and pinch the canvas.
3. **Always-Present Engineering Footer:**  
   All pages (including reading dossiers and Laboratory) reserve `38px` at the bottom for telemetry (`PROCEDURAL ANATOMY` / sample counts / frame timing).
4. **Dossier Wasted Gutter (`paper { padding: 40px 45px 90px 150px }`):**  
   The `150px` left padding exists solely to clear the floating `.livingMap` box, shifting long-form text right and squeezing medium viewports, while `.knowledgeSheet` itself opens inside an `inset: 70px 0 39px` inner scroll box rather than natural document flow.

---

## 4. Branding, Navigation & Component Hierarchy Audit

1. **Flat Button Uniformity (`button { border: 1px solid #29382e; }`):**  
   Primary CTAs (`Explore the organism`, `Open experiment`), secondary links, toggle buttons, and metadata pills share near-identical thin bordered styling. Visitors cannot scan the single primary action on a view.
2. **No Mobile Navigation Collapse:**  
   On `390×844` (`16_mobile_home.png`), `Manas Shrivastava` wraps onto two lines beside 4 nav buttons (`Field`, `Atlas`, `Laboratory`, `Settings`), cramping header spacing.
3. **Inconsistent Control Patterns & Missing Dialog Focus Hygiene:**  
   `Search topics` and `Settings` render as `<aside>` overlays without `Esc`-to-close keyboard handling, backdrop dismissal, or focus restoration; `<details>` disclosures (`.connections`, `.signalLegend`) sit at top-right/bottom-right corners without unified iconography.

---

## 5. Knowledge Graph, Camera & Minimap Audit

1. **Literal Jellyfish Metaphor in Global & Topic Views (`anatomy.ts`, `Organism.tsx`):**  
   Both global view and topic expansion warp points into `mantle()` bells—producing a single macro jellyfish on `/` and `/universe` and one miniature jellyfish per subtopic in topic views (`04_domain_mathematics.png`, `05_topic_snowflake_node.png`). Selecting a subject should reveal an organic computational network of distinct domain nodes and clear edges rather than clonal bells.
2. **Hero Composition Overlap & Cramped Domain Clustering (`03_global_map.png`):**  
   On `/`, the macro jellyfish fills the middle right while overlapping behind `Neural organism`. On `/universe`, the 5 root domains cluster closely along the lower filament sweep (`Mathematics and Statistics` near lower-left, the other four tight around center-right), leaving the top mantle bell empty of nodes.
3. **Non-Literal Wireframe Minimap (`LivingMap.tsx`):**  
   The bottom-left `.livingMap` draws 55 static parametric curves (`mantle()` + `filament()`) in an SVG with a drift animation (`@keyframes drift`) that does not reflect actual 2D topic/domain positions or camera framing. Its `<select aria-label="Jump to region">` also suffers truncation (`Navigate map...`).
4. **Known Architectural Scope Boundary (Deferred to Codex):**  
   `Organism.tsx` currently rebuilds `neighborhood(mode)` when `id` changes, resetting global context instead of smoothly spotlighting a branch inside the full `260`-node 3D graph. This full persistent-topology rewrite and synchronized 2D minimap live projection are documented for Codex in Phase 4.5B/5 while visual improvements (domain colors, cluster nodes, reduced noise, label anchor clarity, real domain/neighborhood minimap projection, Orbit pause during pointer interaction, hover cursor feedback) are applied safely within the current architecture.

---

## 6. Contextual Info, Dossiers, Projects & Snowflake UX Audit

1. **Snowflake Simulator Workspace Problems (`10_snowflake_generate.png`, `11_snowflake_grow.png`, `18_mobile_simulator.png`):**  
   - **Verbose header & competing actions:** Long title (`Snowflake Symmetry & Growth Simulator`), technical subtitle, and 4 near-equal header buttons push the canvas down on `1440×900` and below the fold on mobile.
   - **Buried core playback & export controls:** In `Crystal Growth` (`11_snowflake_grow.png`), `Start / Single step / Restart` are pushed to the bottom of a `285px`-wide scrollable right sidebar (`overflow: auto`), and `Export PNG / Download specimen / Import specimen` sit even further down below the viewport fold! Camera buttons (`+`, `−`, `Fit artwork`, `Reset camera`), touch toggle, and diagnostics sit under the canvas, stretching vertical height.
   - **Too many dense numeric sliders upfront:** Seven scientific parameters appear at equal weight above `Start` and `Export`. Secondary math tuning belongs inside an expandable `Advanced settings` section.
   - **Stale/awkward visual state & missing fullscreen / gallery bridge:** Mode labels use `Mirror Drawing`, `Procedural Generation`, `Crystal Growth` instead of crisp action terms (`Draw`, `Generate`, `Grow crystal`); presets are plain `<select>` dropdowns with zero visual preview; gallery specimens require manual file download + re-upload instead of a seamless one-click load-into-simulator bridge where supported; performance readouts (`0.7 ms render`, `16.2 ms worker batch`) sit visibly below the canvas at all times; source install CLI blocks appear immediately beneath the workspace.
2. **Dossiers & Projects Catalogue (`/knowledge/*/dossier`, `/laboratory`, `/laboratory/snowflake/dossier`):**  
   - Reading pages render long dark-green monospace blocks on dark green gradients (`07_topic_dossier.png`, `13_scientific_dossier.png`, `15_competitive_programming.png`) instead of calm editorial high-contrast light/dark surfaces with crisp sans body typography and clear back-navigation.
   - `/laboratory` feels like a developer technical record (`LAB / 001` monospace table & muted ASCII divider) instead of a public, visually expressive Projects page leading with `Snowflake Generator`.

---

## 7. Summary of Independent Accessibility & Technical Fixes Needed

- Remove fake engineering telemetry from the public page chrome (`footer`) into an optional diagnostics toggle inside Settings.
- Enforce `>= 44px` interactive hit targets on mobile, WCAG AA contrast (`>= 4.5:1` for normal copy, `>= 3:1` for large headings/UI components) on both dark (`#000`) and light (`#FFF`) surfaces, keyboard `Esc` dismissal + focus return on dialogs/drawers/popovers, and strict `prefers-reduced-motion` support across scroll transitions, particle turbulence, and CSS motion.
- Preserve lazy loading: homepage (`/`) and `/universe` must never fetch Projects/Snowflake or WebP gallery assets until visited, and leaving `/laboratory/snowflake` must keep `growth.worker` terminated (`active === 0`).
