# Phase 4B — Laboratory Interface & Snowflake Integration

Implemented on branch `feature/laboratory`, branched from `feature/snowflake-generator` (`5994b1f`). Production (`main` @ `5e99986` / `v0.3.2`) and `dev` (`d5d382d`) remain untouched pending review.

## Canonical Route Structure

| Route | Component | Purpose |
|---|---|---|
| `/laboratory` | `src/laboratory/Laboratory.tsx` | Editorial project catalogue (`LAB / 001`) with cover specimen, provenance, links, and related atlas topics |
| `/laboratory/snowflake` | `src/laboratory/ProjectPage.tsx` | Full-width experiment workspace embedding lazy `SnowflakeSimulator`, specimen gallery, desktop source distribution, and atlas cross-links |
| `/laboratory/snowflake/dossier` | `src/laboratory/ProjectDossier.tsx` | Scientific dossier covering Sections A–H (Overview, Symmetry, Procedural, Crystal Growth, Architecture, Validation, Limitations, References) |
| `/laboratory/*` (unmatched) | `src/laboratory/LaboratoryRouter.tsx` | Falls back cleanly to the `/laboratory` catalogue without breaking atlas fallback behavior |

## Project Registry & Module Layout

- **`src/laboratory/projects.ts`:** Typed `LabProject`, `GallerySpecimen`, and `SourceDistributionInfo` definitions (`projectById`, `projectByTopicId`). New projects can be appended to `projects` without redesigning layouts.
- **`src/laboratory/LaboratoryRouter.tsx`:** Single lazy-loaded route entry imported from `src/main.tsx` via `React.lazy`.
- **`src/laboratory/components/ErrorBoundary.tsx`:** Scoped React ErrorBoundary wrapping `SnowflakeSimulator` with retry, dossier navigation, and Laboratory return recovery actions.
- **`src/laboratory/components/GallerySection.tsx`:** Curated 7-specimen archive with accessible `<dialog>` plate inspection (`Esc` / backdrop / close button) and downloadable specimen `.json` / `.svg` files.
- **`src/laboratory/components/SourceDistribution.tsx`:** Source repository link, GitHub `.zip` archive download, Python 3.11+ install commands, OS compatibility notes, and explicit disclosure that packaged desktop binaries are unavailable.
- **`src/laboratory/laboratory.css`:** Strictly scoped under `.lab-page`, `.lab-dialog`, and `.lab-sim-host` with `min-width: 0` / `minmax(0, 1fr)` mobile grid guards; zero global styles affect `/` or `/universe`.

## Simulator Integration & Lazy-Loading Boundaries

- **Lazy boundary 1 (`src/main.tsx`):** `const LaboratoryRouter = lazy(() => import('./laboratory/LaboratoryRouter'))` ensures Laboratory code, CSS, metadata, and gallery images are never fetched when visiting `/` (`Field`), `/universe`, or `/knowledge/*`.
- **Lazy boundary 2 (`src/laboratory/snowflake/index.ts`):** `SnowflakeSimulator` (`default` export) is itself a `React.lazy` wrapper imported by `ProjectPage.tsx` inside `<ErrorBoundary>` and `<Suspense>`. Visiting `/laboratory` loads `LaboratoryRouter` without loading `SnowflakeSimulator` or `growth.worker`.
- **Worker & WebGL lifecycle:** Entering `/laboratory*` unmounts `<Organism>` so no background Three.js WebGL/animation loop runs behind the simulator. Leaving `/laboratory/snowflake` unmounts `SnowflakeSimulator`, terminating any active `growth.worker` instance (`workerAudit.active === 0`).
- **Contract preserved:** Uses exact `SnowflakeSimulatorProps` (`initialMode?: "draw" | "procedural" | "growth"`, `className?: string`) without modifying `src/laboratory/snowflake/`.

## Scientific Content & Gallery Provenance

- **Technical sources:** Derived directly from `snyrxm/snowflake` (pinned commit `a7ef9f89e1ba8f3e53ad9fcb675472b8fd21230c`), `docs/phase4/snowflake-engine.md`, and Clifford A. Reiter (2005), *A local cellular model for snow crystal growth* (Chaos, Solitons & Fractals 23).
- **Gallery specimens (`public/laboratory/snowflake/`):**
  - Generated from `snyrxm/snowflake @ a7ef9f8` (`examples/make_gallery.py`) and encoded to optimized `640×640` WebP (`22.5–74.5 KB` per plate) plus `mirror_drawing.svg` (`13.9 KB`):
    1. `Hexagonal Ribbon` (`draw`, `N = 6`, `Ice`, vector `.svg` included)
    2. `Classic Snowflake` (`procedural`, `seed: 2026`, `Ice`, `.json` specimen)
    3. `Stellar Arm` (`procedural`, `seed: 2026`, `Crystal`, `.json` specimen)
    4. `Faceted Plate` (`procedural`, `seed: 2026`, `Aurora`, `.json` specimen)
    5. `Cellular Stellar` (`growth`, `Stellar`, `seed: 2026`, `1,510` steps, `Crystal`, `.json` specimen)
    6. `Delicate Plate` (`growth`, `Delicate Plate`, `seed: 2026`, `2,150` steps, `Ice`, `.json` specimen)
    7. `Wild Fern` (`growth`, `Wild Fern`, `seed: 2026`, `1,660` steps, `Monochrome`, `.json` specimen; explicitly documented as NumPy PCG64 original vs MT19937 browser replay)
- All 6 `.json` specimen configurations validate against `parseSpecimen()` and load cleanly via `SnowflakeSimulator`'s `Import specimen` input.

## Distribution Links & Desktop Status

- Repository: `https://github.com/snyrxm/snowflake` (`a7ef9f8`, no GitHub Releases or tags published).
- Source archive: `https://github.com/snyrxm/snowflake/archive/refs/heads/main.zip`.
- Prebuilt executables (`.app`, `.exe`, `AppImage`) are **not available**; documented explicitly in `SourceDistribution.tsx`.

## Related Knowledge Atlas Topics

Verified canonical IDs in `content/topics.json` linked from Laboratory pages and reciprocally from `src/main.tsx` / `src/features/Dossier.tsx`:
`snowflake-generator`, `computational-geometry`, `linear-algebra`, `mathematical-modeling`, `recursion`, `cellular-automata`, `numerical-methods`, `rotational-symmetry`, `generative-art`, `random-seeds`, `hexagonal-lattices`, `mirror-drawing`, `crystal-growth` (plus `projects-and-experimentation` in atlas navigation).

## Responsive Design, Compatibility & Known Limitations

- **Tested viewports (headless Google Chrome):** Desktop (`1440×900`), Tablet (`780×840`), and Mobile (`390×844`) pass with `0` console errors, `0` failed requests, and `scrollWidth <= innerWidth`.
- **Untested environments:** Safari, Firefox, and physical mobile hardware remain untested in automation (only macOS headless Chrome emulation was available).
- **Known limitations:**
  - `SnowflakeSimulator` remains decoupled from global atlas search except via the `snowflake-generator` and `projects-and-experimentation` nodes/dossiers.
  - Gallery specimen loading uses file download + simulator `Import specimen` rather than an imperative prop API.
  - Main website entry chunk remains ~826 kB (Three.js + React + bundled atlas JSON); optimization is scheduled separately.
