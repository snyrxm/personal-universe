# Personal Universe — Visual Design System (Phase 4.5A)

**Applies to:** `feature/visual-redesign` (`Home /`, `Explore /universe`, `/knowledge/*`, `Projects /laboratory`, `Snowflake /laboratory/snowflake`, and Scientific Dossiers `/laboratory/snowflake/dossier`)  
**Font stack:** Self-hosted `Geist` variable sans-serif (`@fontsource-variable/geist`, OFL-1.1) and `JetBrains Mono` variable monospace (`@fontsource-variable/jetbrains-mono`, OFL-1.1).

---

## 1. Design Principles

1. **Achromatic clarity first:** UI chrome, surfaces, cards, typography, and dividers stay neutral (`#000000`, `#101010`, `#181818`, `#FFFFFF`, `#F5F5F5`). Color belongs to computational artwork, knowledge domain identity, and selective editorial emphasis—never tinted backgrounds or terminal green chrome.
2. **Artwork & data carry the drama:** Generous negative space surrounds dense multi-domain particle fields, fractal snowflake geometry, and verified data plots.
3. **Clear action hierarchy:** Every screen distinguishes one unmistakable Primary action, optional Secondary actions, and lightweight Tertiary links.
4. **Honest progressive disclosure:** Visitors see intuitive language (`Home`, `Explore`, `Projects`, `Draw`, `Generate`, `Grow crystal`, `Learn more`, `How it works`); advanced math parameters, particle shaders, and performance diagnostics live behind explicit disclosure controls.
5. **Responsive composition, not scaled-down desktop:** Layout grids adapt fluidly across `1920`, `1440`, `1280`, `1024`, `780`, and `390` viewports and up to `200%` browser zoom without overlapping controls or clipping headings.

---

## 2. Color Tokens

### Neutral Foundations
```css
:root {
  /* Dark environment (Hero, Knowledge Map, Creative Workspace) */
  --bg-dark: #000000;
  --bg-dark-subtle: #101010;
  --surface-dark: #181818;
  --surface-dark-hover: #222222;
  --border-dark: #303030;
  --border-dark-strong: #4a4a4a;
  --ink-dark: #f5f5f5;
  --ink-dark-muted: #a8a8a8;
  --ink-dark-dim: #737373;

  /* Light editorial environment (Editorial cards, Knowledge & Scientific Dossiers) */
  --bg-light: #ffffff;
  --bg-light-subtle: #f5f5f5;
  --surface-light: #efefef;
  --border-light: #e1e1e1;
  --border-light-strong: #c8c8c8;
  --ink-light: #111111;
  --ink-light-muted: #5e5e5e;

  /* Semantic & focus */
  --focus-ring: #ffffff;
  --focus-ring-light: #111111;
  --danger: #e57373;
  --spectral: linear-gradient(92deg, #ed907c 0%, #ddb870 28%, #76cda4 56%, #78b8f5 80%, #bc91ec 100%);
}
```

### Knowledge Domain Palette (Consistent across WebGL, Labels, Legends, Minimap, Badges)
| Domain | Token | Hex | Shape / secondary encoding |
|---|---|---|---|
| Computer Science | `--domain-cs` | `#78B8F5` | Solid circle (`●`) / core ring |
| Mathematics and Statistics | `--domain-math` | `#DDB870` | Diamond / warm gold indicator |
| Programming and Tools | `--domain-prog` | `#ED907C` | Square / coral accent |
| Competitive Programming | `--domain-cp` | `#76CDA4` | Double ring / mint accent |
| Projects and Experimentation | `--domain-proj` | `#BC91EC` | Polygon / violet star accent |

---

## 3. Typography Tokens

- **Sans (`--font-sans`):** `'Geist Variable', 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`  
  Used for headlines, editorial prose, navigation, buttons, labels, tooltips, and descriptions.
- **Mono (`--font-mono`):** `'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace`  
  Reserved strictly for ASCII artwork, mathematical equations/code blocks, random seeds, numeric readouts (`font-variant-numeric: tabular-nums`), and CLI source commands.

| Role | Token | Size & Leading | Tracking |
|---|---|---|---|
| Hero display | `--text-hero` | `clamp(2.75rem, 6.8vw, 6.75rem)` / `0.94` | `-0.045em` (`font-weight: 700`) |
| Main page title | `--text-h1` | `clamp(2.125rem, 4.2vw, 3.75rem)` / `1.02` | `-0.035em` (`font-weight: 700`) |
| Editorial section title | `--text-h2` | `clamp(1.625rem, 3vw, 2.75rem)` / `1.08` | `-0.03em` (`font-weight: 600`) |
| Topic / card title | `--text-h3` | `clamp(1.375rem, 2.1vw, 2rem)` / `1.18` | `-0.02em` (`font-weight: 600`) |
| Body copy | `--text-body` | `1rem` (`16px`) / `1.65` | `0` (`font-weight: 400`, measure `<= 68ch`) |
| Navigation & buttons | `--text-ui` | `0.9375rem` (`14–15px`) / `1.2` | `-0.01em` (`font-weight: 500`) |
| Graph node label | `--text-node` | `0.8125rem` (`13px`) / `1.3` | `0` (`font-weight: 500`) |
| Technical metadata | `--text-meta` | `0.75rem` (`12px`) / `1.4` | `0.06em` (`--font-mono`) |

---

## 4. Spacing & Layout Scale

Base scale tokens: `--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-6: 24px`, `--space-8: 32px`, `--space-12: 48px`, `--space-16: 64px`, `--space-24: 96px`.

- **Page gutters:** `--gutter: clamp(16px, 4vw, 64px)`
- **Max container width:** `1360px` (standard editorial), `1480px` (creative workspaces), `860px` (reading column in dossiers).
- **Document scroll policy:** `/` (`Home`), `/laboratory` (`Projects`), `/laboratory/snowflake`, `/laboratory/snowflake/dossier`, and `/knowledge/*/dossier` use standard document flow scrolling (`min-height: 100svh`, normal page scrollbar, sticky minimal top bar). Only `/universe` & `/knowledge/:id` interactive map routes use a bounded viewport stage for full-bleed 3D camera interaction.

---

## 5. Component Rules

- **Header:** Single horizontal bar (`height: 64px`) with subtle bottom hairline (`1px solid var(--border-dark)` or translucent frosted dark `rgba(0,0,0,0.82)` when scrolling). Left wordmark: lowercase `manas` only (no asterisk/icon). Center/Right nav: `Home`, `Explore`, `Projects`, plus a compact accessible Settings icon button (`aria-label="Preferences"`).
- **Mobile navigation (`<= 768px`):** Wordmark (`manas`) on left; clean `Menu` toggle button + compact Settings icon on right, opening a high-contrast accessible navigation sheet (`Home`, `Explore`, `Projects`) with `44px+` rows and `Esc` / backdrop closing.
- **Buttons:**
  - **Primary (`.btn-primary`):** Solid high-contrast pill/sharp-radius (`border-radius: 6px`), white fill `#F5F5F5` + black text `#000` on dark surfaces (inverted on light surfaces).
  - **Secondary (`.btn-secondary`):** Hairline `1px solid var(--border-dark-strong)`, transparent/elevated dark fill `#141414`, primary text ink.
  - **Tertiary / Link (`.btn-ghost`):** Zero border, crisp underline/arrow indicator, muted ink brightening on hover.
  - **Disabled states:** `opacity: 0.38`, `cursor: not-allowed`, no hover border lift.
- **Sliders / Inputs / Selects / Checkboxes:** Clean neutral tracks (`#2c2c2c`) with white or subtle spectral thumb indicator, `40–44px` accessible hit targets, clear `:focus-visible` `2px` solid ring with `3px` offset.
- **Dialogs & Drawers:** Native `<dialog>` or ARIA-modal containers with focus trap / return, visible close icon button, and `Esc` dismissal.

---

## 6. Motion Rules

- Hover & press micro-feedback: `140ms cubic-bezier(0.2, 0.8, 0.2, 1)`.
- Drawers, panels, accordions & sheet expansion: `220ms–260ms`.
- Route / section fades: `200ms–300ms` (never block interaction behind long curtains).
- Pointer disturbance on particle hero: spring-damped attraction/displacement (`lerp`) returning smoothly to resting flow.
- **Reduced motion (`@media (prefers-reduced-motion: reduce)`):** Disables smooth parallax, idle camera drift, entrance transforms, and continuous animations; sets transitions cleanly to `0ms` while keeping interactive click/focus feedback instant.

---

## 7. Graph Visualization Rules

- **Aesthetic shift:** Replace green jellyfish clones with a multi-domain 3D computational particle network where the root cluster spans soft organic ribbons across the 5 domain palettes (`#78B8F5`, `#DDB870`, `#ED907C`, `#76CDA4`, `#BC91EC`).
- **Node hierarchy:** Distinct point sizes & halo contrast for **Root / Global**, **5 Domain Hubs**, **Academic Subtopics**, and **Laboratory Projects** (`snowflake-generator`), paired with optional progress rings/markers for recorded activity.
- **Edge clarity:** Higher-contrast `LineSegments` tinted by active/connected domains (`vertexColors` or focused line highlights) while unrelated edge noise dims into the background.
- **Interaction & collision discipline:** Orbit pauses auto-drift on pointer interaction (`dragging` or active hover); hovered nodes enlarge subtly and reveal neighboring labels even at default label density; anchor-centered label positioning with vertical stacking avoids text overlap and viewport clipping.
- **Minimap:** Render actual projected positions of the 5 domains and active local neighborhood nodes/edges with domain colors and a selected-node ring—replacing the fake wireframe jellyfish SVG—while explicitly documenting persistent global 260-node topology synchronization as Codex's Phase 4.5B task.

---

## 8. Desktop, Tablet & Mobile Responsive Rules

- Tested target widths: `1920×1080`, `1440×900`, `1280×800`, `1024×768`, `780×840`, `390×844`, plus `125%`, `150%`, `200%` zoom.
- **Homepage:** Two-column asymmetric hero at `>= 960px` (bottom-left headline + right particle field); single-column stacked hero at `< 960px` keeping particle field visible above/beside headline without horizontal scroll or blocking touch page scroll (`touch-action: pan-y` on mobile homepage canvas).
- **Atlas:** Desktop left contextual info drawer (`width: 340px`, clear of graph stage) + compact bottom-left minimap + top-right Search/Connected/Legend controls; Mobile collapsible bottom inspector sheet + clean top control strip (`<= 768px`) so the 3D network retains open space.
- **Snowflake Generator (`/laboratory/snowflake`):** Concise `Snowflake Generator` header above a dominant desktop studio layout: wide canvas (`>= 68%` viewport width) with compact mode bar (`Draw` · `Generate` · `Grow crystal`), primary action / playback controls + presets (with authentic rendered thumbnails!) + theme selector + prominent `Export` controls all visible without page scrolling; collapsible `Advanced settings` accordion for deep mathematical sliders; optional fullscreen toggle (`Fullscreen` / `Exit fullscreen`); clean `Import / Specimen` modal or drawer; source CLI moved cleanly into a secondary below-fold Source & Technical section.

---

## 9. Before-and-After Design Objectives

| Surface / Feature | Before (Phase 4B) | After (Phase 4.5A) |
|---|---|---|
| **Palette** | Muddy forest green (`#030504` / `#91c9a2`) everywhere | Pure black (`#000000`) & pure white (`#FFFFFF`) editorial neutrality + 5 vibrant domain accents |
| **Typography** | Georgia serif + `12px` monospace body everywhere | `Geist` variable grotesque sans-serif hierarchy (`16px` body, `48–112px` display) + `JetBrains Mono` strictly for code/data |
| **Brand & Nav** | `✳ Manas Shrivastava` · `Field / Atlas / Laboratory / Settings` | `manas` · `Home / Explore / Projects` + clean Settings icon drawer |
| **Landing (`/`)** | Single locked `100svh` viewport, green jellyfish, `"Neural organism"` | Scrollable multi-section editorial experience: colorful pointer-reactive particle hero (`"Explore what I've done."`), Snowflake Generator visual spotlight (white editorial inset), Knowledge Atlas showcase (`5` colored domains), verified Codeforces milestone preview, minimal footer |
| **Knowledge Map** | Green jellyfish macro + clonal mini-jellyfish per topic, fake wireframe minimap, `Read dossier` / `Signal legend` | Organic multi-colored computational network with domain hues, node hierarchy, hover highlight, real domain/neighborhood SVG minimap, clear actions (`Learn more`, `Try simulation`, `How it works`), `Fit map / Map legend` controls |
| **Projects (`/laboratory`)** | Monospace technical record card with green border & metadata table | Bold editorial project showcase centered on real Snowflake artwork, intuitive summary, prominent primary CTA (`Open Snowflake Generator`) & `How it works` |
| **Snowflake (`/laboratory/snowflake`)** | Verbose header, buried playback/export in `285px` sidebar, raw diagnostics footer | Studio-first layout: compact header, dominant canvas, visible `Draw / Generate / Grow crystal` modes, top-level preset thumbnails + `Start`/`Generate` + `Export`, collapsible `Advanced settings`, fullscreen mode, hidden diagnostics toggle |
| **Dossiers** | Dark green monospace sheets squeezed left by `150px` | Crisp high-contrast light editorial pages (`#FFFFFF` surface, `#111111` ink, generous reading measure, interactive KaTeX-free clean math blocks, clear back navigation) |
