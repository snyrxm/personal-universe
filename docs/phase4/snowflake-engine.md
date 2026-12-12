# Phase 4A — Snowflake browser engine

Implemented on `feature/snowflake-generator`, based on `origin/dev` at `d5d382d`. This is the simulator module only. Laboratory routes, catalogue, project metadata, dossier, gallery and source/download sections belong to Phase 4B integration. Production and the atlas renderer are unchanged.

## Source provenance

Ported from [snyrxm/snowflake, commit a7ef9f89e1ba8f3e53ad9fcb675472b8fd21230c](https://github.com/snyrxm/snowflake/tree/a7ef9f89e1ba8f3e53ad9fcb675472b8fd21230c). The reference checkout was treated as read-only and its Git status remained clean. All **172 original Python tests passed** in an isolated Python 3.11 environment (NumPy, Pillow, Pygame, pytest), with bytecode and pytest cache writes disabled. No changes were made to the original desktop project. No license file was present in that checkout; this port does not introduce a new license declaration.

Reviewed implementation: `core/{geometry,symmetry,hexgrid,config}.py`, all three `modes/`, `rendering/{coordinate_system,renderer,colors}.py`, `state.py`, exports, tests and the gallery generator. `engine/source-config.json` and `rendering/themes.json` retain source defaults, bounds, help text, preset overrides and artwork palettes. Test fixtures record the pinned source commit.

## Public component contract

```ts
export interface SnowflakeSimulatorProps {
  initialMode?: "draw" | "procedural" | "growth";
  className?: string;
}
```

Default export: `src/laboratory/snowflake/SnowflakeSimulator.tsx`. No required props; default mode is `draw`. The component owns model state, canvas, mode/preset/seed/parameter controls, playback, camera, history, scoped keyboard shortcuts, PNG/SVG export and specimen import/export. Each instance owns and disposes its worker. Growth begins paused, including with reduced motion enabled.

Use the lazy entry point under a host-owned Suspense boundary:

```tsx
import { Suspense } from "react";
import SnowflakeSimulator from "../../laboratory/snowflake";

<Suspense fallback={<p>Loading simulator…</p>}>
  <SnowflakeSimulator initialMode="procedural" className="project-simulator" />
</Suspense>
```

Alternatively, `React.lazy(() => import("../../laboratory/snowflake/SnowflakeSimulator"))` preserves the same contract. Do not eagerly import the concrete component from the main route shell. Mount it only in the active project route and **unmount it on departure** rather than leaving a hidden mounted simulator. The module never alters browser history or website routing. All CSS selectors are scoped beneath `.snowflake-simulator`; artwork palettes do not change the surrounding site's theme. Provide a reasonably wide host area and normal vertical scrolling. The host should supply its project error boundary.

## Module boundaries

| Path under `src/laboratory/snowflake/` | Responsibility |
|---|---|
| `index.ts` | Lazy React entry; type exports |
| `types.ts` | Props, geometry, model parameters, snapshots and specimen schema |
| `engine/geometry.ts`, `mirror.ts` | Pure world-space transformations, wedge constraints, drawing history and symmetric erasing |
| `engine/random.ts`, `procedural.ts` | Python-compatible integer-seeded MT19937 and bounded recursive branching |
| `engine/hexgrid.ts`, `growth.ts` | Float64 hexagonal lattice, noise, diffusion, attachment, frozen state and freeze times |
| `engine/config.ts`, `source-config.json` | Validation and original parameter/preset definitions |
| `engine/specimen.ts` | Validated versioned JSON serialization |
| `workers/` | Demand-driven module worker, transferable snapshots, lifecycle controller and typed protocol |
| `rendering/` | Camera transforms, cached hex-cell rasterization, vector rasterization and artwork palettes |
| `export/artwork.ts` | Guide-free high-resolution PNG and real vector SVG |
| `ParameterControl.tsx`, `simulator.css` | Scoped accessible controls and layout |
| `tests/` | Mathematical invariants and Python-generated reference fixtures |

Engine modules have no React, DOM or rendering dependency. Canvas is view-only; panning and zoom never change geometry or the lattice. The original Python source is not needed at runtime. No backend, network API, Pyodide or paid infrastructure is involved.

## Feature parity by mode

### Mirror Drawing

N-fold cyclic or dihedral symmetry, optional reflection, active wedge clamping, guide snapping, wedge guide display, draw from any sector, stroke width, undo/redo, symmetric whole-stroke erasing, undoable clear, camera zoom/pan, mouse/touch/stylus pointer input and vector storage. Starting in another sector fixes the stroke's rotation into the first wedge; its replicated copy remains under the input pointer. This preserves the Python model's boundary clamping behavior when a stroke leaves that wedge.

Source bounds: symmetry **2–12** (default 6), line width **1–12**, step 0.5 (default 3). Boolean defaults: reflection on, constrain on, snap off. Widths are world units multiplied by **1/350**. Consecutive points closer than **0.004** world units are thinned. Original limits remain 4,000 points/stroke and 2,000 strokes, with a stricter browser-wide **25,000 stored points** budget and bounded history (at most 100 snapshots, further pruned when cumulative referenced points exceed 100,000). Limits report an error rather than silently dropping scientific parameters.

Presets: **Snowflake (6), Square (4), Star (5), Pinwheel (8)**.

### Procedural Generation

One local +x arm is recursively generated and then rotated upward. Each child subtree is generated once, placed at +angle, mirrored to −angle, and tapered by site position and recursion depth. The full crystal is N rotated copies. Central plate edges form the outer and inner N-gons. Every site consumes the original four random samples in the original order, including sites that do not spawn.

| Parameter | Source range | Default |
|---|---:|---:|
| Symmetry | 2–12 integer | 6 |
| Recursion depth | 0–6 integer | 3 |
| Branch sites | 1–8 integer | 4 |
| Branch length | 0.05–0.9 | 0.42 |
| Branch angle | 10–85 degrees | 60 |
| Branch probability | 0–1 | 0.8 |
| Length decay | 0.1–0.9 | 0.35 |
| Angle variation | 0–30 degrees | 4 |
| Randomness | 0–1 | 0.25 |
| Thickness | 0.5–10 reference pixels | 3 |
| Central plate | 0–0.5 | 0.12 |
| Arm length | 0.1–2; greater than central plate | 1 |
| Seed | unsigned 32-bit integer | 2026 |

Original constants: minimum branch length 0.006, width decay 0.72, minimum width 0.5/350, sites from 0.12 to 0.92, tip taper 0.75. Fairly partitioned recursion budgets cap each arm at **2,500 branching segments**, plus up to **two plate edges**, exactly as in Python. UI reports truncation.

Presets: **Classic Snowflake, Delicate, Dendritic, Plate, Stellar**. All source overrides are retained.

### Crystal Growth

Axial `(q,r)` coordinates with implicit cube coordinate `s=-q-r`, six explicit neighbours, hexagonal simulation domain and an external fixed-vapour reservoir. A padded rectangular typed-array storage layout does not change the hexagonal topology. Initially one centre cell is frozen; all other cells contain background vapour.

For every step, frozen cells and their six-neighbour boundary are receptive. Free vapour is zero there and equals mass elsewhere. Diffusion uses `u_next = u + α/2 × (mean6(u) − u)`. Receptive cells retain existing mass and gain `(γ + u_next) × kinetics`; other cells receive `u_next`. Outside-domain mass is restored to β. Cells reaching the threshold freeze permanently, recording their first freeze step. Growth stops when newly frozen cells reach `radius − 3`.

Kinetics uses `1 + A cos(6(φ − π/2))`, multiplied by seeded irregularity. Symmetric irregularity averages over all 12 D6 transformations and restores peak amplitude. The model preserves Float64 mass and Int32 freeze times. Themes use freeze time, excess mass and 90-step growth bands to reveal structure.

| Parameter | Source range | Default |
|---|---:|---:|
| Supersaturation β | 0.05–0.95; below threshold | 0.50 |
| Attachment γ | 0–0.05 | 0.0005 |
| Diffusion α | 0.1–2 | 1 |
| Growth threshold | 0.6–1.5 | 1 |
| Anisotropy | −0.9–0.9 | 0 |
| Irregularity | 0–0.5 | 0 |
| Symmetric irregularity | boolean | true |
| Speed | 1–60 requested steps/batch | 12 |
| Grid radius | 40–280 integer | 160 |
| Seed | unsigned 32-bit integer | 2026 |

Presets: **Stellar, Dendritic, Delicate Plate, Sectored Plate, Branching Crystal, Needle Star, Wild Fern**.

Start, pause, single step, restart, live speed adjustment, radius control, vapour toggle, step count and frozen-cell count are implemented. In the component, changing a **model** parameter resets the simulation so seed + parameters + step count describes a reproducible specimen. Speed changes keep the crystal. The pure engine also retains Python's live-rate `updateConfig` behavior, tested independently; that API requires callers to record any parameter history if they want reproducible live experiments.

## Scientific summary for the dossier

Mirror drawing illustrates cyclic and dihedral group actions on planar polylines. Procedural generation is a seeded recursive geometric construction with paired branches and tapering. Crystal growth is the original project's **Reiter-inspired local hexagonal cellular automaton**, extended with sixfold attachment anisotropy and optional seeded irregularity. It is a visual, physics-inspired model, **not an exact atmospheric simulation**: it does not model heat transport, real temperature dependence or full faceting kinetics. No growth result is evidence of a measured natural snow crystal.

## Reproducibility and parity

- **Exact random-stream parity:** 1,000 successive CPython `random.Random(seed).random()` values match for each of seeds 0, 1, 2026, 48291 and 4294967295. This covers the supported unsigned 32-bit seed path, including MT19937 array seeding and 53-bit floating-point sampling.
- **Tolerance-based procedural parity:** all five source presets at seed 2026 match segment counts, budget flags, widths and all base-arm coordinates within **1e-11**. Trigonometric library rounding means bitwise geometry equality across languages is not promised.
- **Tolerance-based growth parity:** complete noise-free radius-40 arrays at steps 1 and 300, an anisotropic case at step 150, and a fast boundary-stop case at step 37 match Python mass within **2e-11**. Frozen masks, freeze-time arrays and boundary-stop flags match exactly for these fixtures.
- **Browser-only noisy-growth reproducibility:** NumPy uses `default_rng`/PCG64; this port deliberately uses its local MT19937 generator for irregularity. Noisy Python and browser crystals for the same numeric seed need not match. Browser repeated runs are exact within the tested implementation, including D6 symmetry checks for symmetrized fields. No cross-engine bitwise guarantee is made across all browser math libraries or arbitrary long threshold-sensitive runs.
- **Rendering:** Canvas 2D antialiasing and restrained, unblurred colour output replace Pillow's supersampling/glow composition. Themes, radial vector colouring and growth history colouring are retained; pixel parity is not claimed.

Specimens are validated JSON with `schemaVersion: 1`, `engine: "snowflake-browser-1"`, mode, seed, full parameters, artwork theme and growth step count. Import replays growth in bounded worker batches; pause cancels replay at the current step. Download serializes the actual displayed state. Imports are limited to 20 KB and **100,000 steps**; unknown parameters, invalid bounds, non-integer seeds and incompatible versions are rejected. Browser execution also stops at 100,000 steps if the crystal has not reached the boundary. Camera and presentation-only vapour visibility are intentionally not model parameters.

## Worker and rendering lifecycle

The module worker is instantiated only in growth mode. It processes at most 60 steps/request, yielding after approximately 16 ms between indivisible steps. There is exactly one outstanding request, so a slow device cannot accumulate an unbounded queue. Each reply transfers copied mass/frozen/freeze-time buffers, leaving authoritative arrays in the worker. The main thread waits for the reply before scheduling the next batch, with a 40 ms presentation interval. Actual steps per batch are reported by the resulting simulation step count; no physical rate is silently changed.

Changing structural/model settings or restarting terminates and replaces the worker. Switching modes and component unmount terminate it; old handlers are detached. Hidden documents pause growth and replay. Rendering occurs on state/view changes only; there is no idle animation loop. The camera-to-cell lookup and cell backgrounds are cached. DPR is capped at 2 for vectors and 1.5 for lattice rasterization without changing lattice dimensions.

## Controls and exports

Numeric fields commit on blur/Enter; sliders apply validated values and expose source bounds/steps. Attachment uses the original cubic slider response. Touch interaction is opt-in: ordinary vertical page scrolling remains available until enabled (`touch-action: pan-y` when off, `touch-action: none` when enabled). Camera buttons and scoped keyboard controls remain usable on tablet/mobile; shortcuts ignore form fields. Touch and stylus use Pointer Events; pressure does not alter thickness (the original model uses fixed stroke width).

## Canvas sizing & responsive layout

- **Container sizing:** `.snowflake-simulator` enforces `max-width: 100%; min-width: 0` with scoped CSS variables (`--sf-ink`, `--sf-muted`, `--sf-rule`, `--sf-accent`) so it fits inside a standard Phase 4B project section without altering host theme colors.
- **Desktop (`> 800px`):** Two-column CSS grid (`minmax(0, 1fr) 285px`) with sticky canvas column (`height: clamp(380px, 65vh, 800px)`) and scrollable control sidebar (`max-height: 760px`).
- **Tablet & mobile (`<= 800px`):** Stacks to a single column (`grid-template-columns: 1fr`), switches canvas height to `420px`, enlarges buttons/inputs (`min-height: 42px`), and preserves vertical page scrolling until touch drawing/pan is explicitly enabled.
- **Backing store scaling:** `ResizeObserver` tracks CSS pixel dimensions and caps backing DPR at `2` for vector modes (`draw`, `procedural`) and `1.5` for `growth` lattice rasterization.

PNG: all modes, **2048×2048**, fitted to artwork independently of the view camera, no controls or guides. Growth PNG optionally includes the vapour field. SVG: drawing and procedural only, true `<polyline>`/`<circle>` world-space geometry with a y-axis flip; no embedded raster. SVG uses the original exporter’s flat inner-crystal colour rather than pretending to encode raster glow. Filenames include mode and seed or growth step. Empty vector drawings produce a clear error. Downloads and model configuration remain local; no accounts or storage service are used.

## Verification and integration commands

Use Node 22+, the pinned pnpm version, Python 3.11+, and the project's installed dependencies:

```sh
pnpm install --frozen-lockfile
pnpm run validate
python3 scripts/test_records.py
node node_modules/typescript/bin/tsc --noEmit
node scripts/test-snowflake.mjs
pnpm run build
```

`test-snowflake.mjs` bundles the pure TypeScript tests with the existing Vite/esbuild dependency into a temporary directory, runs them with Node, then removes the temporary output. It adds no production dependency. **38 mathematical/reference test groups pass**, covering 5,000 exact random values, symmetry, camera/wedge transforms, drawing history/limits/erasing, all presets, recursion budget, strict validation, hex topology, growth arrays/symmetry/reservoir/boundary behavior and specimen/SVG contracts. Existing content validation and all **4 record tests** pass.

The isolated development harness is `/review/snowflake/index.html` on the Vite development server. It deliberately does not modify the production router. For testing the actual bundled component and worker:

```sh
node node_modules/vite/bin/vite.js build --config review/snowflake/vite.config.mjs
node node_modules/vite/bin/vite.js preview --config review/snowflake/vite.config.mjs --port 5175
# With Playwright installed in the verification environment:
SNOWFLAKE_BASE=http://127.0.0.1:5175 node review/snowflake/browser.cjs
node review/snowflake/interaction.cjs
node review/snowflake/performance.cjs
# Pillow is needed for artifact inspection only:
python3 scripts/verify-snowflake-exports.py
```

Set `CHROME_PATH` if Chrome is not at the script's macOS default; set `NODE_PATH` if Playwright is supplied externally. Test-only scripts are not runtime dependencies. Captures, downloaded artifacts and measurements are in ignored `release/snowflake-review/`. The harness build is in ignored `release/snowflake-harness/`; it is not included in the website deployment.

To regenerate source fixtures/palettes, use a Python environment with the original source dependencies and pass the read-only source checkout to `python -B scripts/snowflake-reference.py CHECKOUT`. To rerun the desktop source suite without changing it: `PYTHONDONTWRITEBYTECODE=1 SDL_VIDEODRIVER=dummy python -m pytest -q -p no:cacheprovider` from that checkout.

Browser checks on the **bundled harness** (`browser.cjs`, `interaction.cjs`, `performance.cjs`, `verify-snowflake-exports.py`, plus desktop `1440×900`, tablet `780×840`, and mobile `390×844` visual verification) cover all three modes, empty-export errors, seed repeatability, PNG downloads in all modes, SVG vector structure, 300-step specimen replay, start/pause/single-step, live speed changes without crystal reset, model parameter changes restarting growth, cached theme background invalidation (`Ice` -> `Aurora`) and vapour toggle updates, worker queue bounds (`maxInflight === 1`) and teardown on unmount, rapid mode switches, invalid configuration rejection, scoped keyboard undo/redo and navigation (`+`, `−`, `Arrows`, `0`, `Space`), real CDP emulated touch drawing (`touchStart`/`touchMove`/`touchEnd`), mobile scroll lock while drawing, zero horizontal overflow across desktop/tablet/mobile, and reduced-motion paused startup. **0 page/console errors** and **0 failed network requests** were observed. Export inspection verifies three `2048×2048` PNGs with dark uncluttered corners and real `<polyline>`/`<circle>` SVG elements. Chromium desktop, tablet, and mobile emulation have been tested; physical phones, Safari, and Firefox have not yet been measured.

## Build and performance evidence

The normal website output retains `dist/assets/index-DqHZM0UO.js` (`822.42 kB`, gzip `221.68 kB`): no simulator code entered the initial homepage bundle. The bundled test harness emits separate lazy chunks (`SnowflakeSimulator-BbrYJ22C.js` `36.70 kB` / gzip `13.23 kB`, `SnowflakeSimulator-CeEvQDjl.css` `4.24 kB` / gzip `1.20 kB`, and `growth.worker-Be78Uwmf.js` `12.13 kB`; React runtime `index-DFKBc08h.js` `225.54 kB` will share the host bundle once integrated into the main app). The existing homepage chunk warning is unchanged. *(Note: these numbers distinguish the isolated test harness from Phase 4B production-route integration, which has not happened yet.)*

Representative headless Chrome measurements recorded in `release/snowflake-review/performance.json` (gitignored local artifact):

| Scenario | Viewport | Grid radius | CPU throttle | Median / p95 render (ms) | Median / p95 worker batch (ms) | Max heartbeat gap (ms) |
|---|---|---:|---:|---:|---:|---:|
| `desktop-default` | `1440×1000` | `160` | `1×` | `8.3` / `14.7` | `10.3` / `11.1` | `35.4` |
| `desktop-maximum` | `1440×1000` | `280` | `1×` | `9.0` / `15.8` | `17.1` / `18.1` | `37.6` |
| `mobile-emulated` | `390×844` | `160` | `4×` | `8.0` / `26.7` | `7.1` / `11.9` | `45.4` |

Values are measured wall-clock render and worker batch durations in headless Chrome on the development Mac, not universal frame-rate claims. Mobile measurements use a `390×844` viewport and `4×` CPU throttling; this does not reproduce physical phone GPUs, thermal throttling, or browser memory pressure. First-time theme switching (`cellBackground` recomputation across `92,160` cells at radius `160`) briefly costs ~50 ms before returning to steady state (~6–9 ms).

## Integration and remaining work

1. Phase 4B mounts the lazy component (`src/laboratory/snowflake`) in the `/lab/snowflake-generator` route inside React `Suspense` and a project error boundary.
2. Recheck surrounding layout, routing, route-unmount worker cleanup, and accessibility in that integrated preview.
3. Test on physical mobile devices and Safari/Firefox before claiming cross-browser/device parity.
4. Merge `feature/snowflake-generator` into `dev` only after approval; production publication on `main` remains a separate approved action.

No production deployment, merge into `dev`, root routing edit, gallery, desktop binary, server, or cloud data store is part of this change. Pushing `feature/snowflake-generator` triggers a Cloudflare Pages branch preview (`feature-snowflake-generator.snyrxm.pages.dev`), which still builds the unmodified atlas routes until Phase 4B integrates the simulator.
