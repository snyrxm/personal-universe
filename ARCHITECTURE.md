# Personal Digital Universe — Architecture

**Implementation status, 10 December 2026.** The approved organism now reads canonical public JSON records. Each /knowledge/:id route retains spatial navigation and /knowledge/:id/dossier opens its reading view. Both share topic relationships, ancestry and minimap state. Provider retrieval runs locally or at build time and visitors consume snapshots. Learning records are independent of curriculum records. See [CONTENT_GUIDE.md](CONTENT_GUIDE.md) for field definitions and update commands.

## Goal and design constraints

Build one personal digital universe with two interchangeable presentations over the same public content, knowledge graph, projects, providers, and URLs. The immersive presentation is the first implementation. The alternative presentation is an extension point only until its references arrive. Content and functionality must not depend on either presentation.

The visual direction is now grounded in the supplied references: dense character-rendered fields, black negative space, compact technical controls, and several distinct information views (anatomy, timeline, calendar/matrix, and relationship plot). The first release should prove a complete immersive journey—entry, ASCII environment, searchable knowledge graph, spatial node detail with minimap, and one usable laboratory project—before adding the long tail of integrations. Do not seed public claims (education, achievements, proficiency, activity, or statistics) unless Manas has supplied or verified them.

## Repository findings and boundaries

- The target directory was empty: no app, package manifest, git repository, hosting configuration, or existing documentation was present.
- A neighboring `../snowflake-simulator` directory contains a Python 3.11+ Pygame project. Its models are separate from Pygame UI: immutable geometry and symmetry utilities, a seeded recursive generator, a seeded hexagonal cellular automaton, validated configuration/presets, rendering, and PNG/SVG export. Its README reports a 172-test suite. The source directory had no `.git` metadata, so no remotes, release history, published builds, or deployment setup could be verified.
- Seven user-provided screenshots are now available and reviewed individually; the per-image interpretation and implementation mapping are in [REFERENCE_ANALYSIS.md](REFERENCE_ANALYSIS.md). The live [Mindcorpus site](https://mindcorpus.org/) adds interaction cues such as a skippable intro, progressive narrative, keyboard shortcuts, spatial presentation, and explicit privacy messaging. Reproduce the visual principles and interaction quality while creating original content, composition, and identity; do not reuse Mindcorpus branding or assets.
- The portrait, alternative-experience design, verified personal content, programming usernames, music assets, and hosting details are not present. Use clearly marked abstract placeholders and keep these data configurable.

## Proposed application shape

Use a static-first React + TypeScript + Vite single-page application. The brief's React/Three.js preference fits the graph and experiments; begin with a deliberately small dependency set and add React Three Fiber/Drei, a graph layout library, animation, or state tooling only when the first interaction needs it. The site must remain readable and navigable without WebGL.

```text
src/
  app/                 router, URL parsing, experience shell, error boundaries
  core/                content contracts, repositories, graph, search, navigation
  experiences/
    entry/             first-visit choice
    immersive/         first presentation
    alternative/       registered extension point; no invented visual design
  engines/             ASCII canvas, graph renderer/layout, shared render lifecycle
  features/            knowledge, laboratory, garden, activity, collections, terminal
  providers/           Codeforces, LeetCode snapshots, GitHub; replaceable adapters
  shared/              accessible controls and design tokens
content/
  profile/ knowledge/ notes/ projects/ interests/ collections/ music/
public/assets/         replaceable portrait, previews, and audio (only when supplied)
scripts/                content validation and snapshot refresh
docs/                   deployment and integration notes as scope grows
```

Avoid creating empty directories or abstraction layers before a feature needs them. The directory sketch is a destination, not a requirement to scaffold everything in phase one.

### Separation of concerns

1. **Content** is authored in versioned local JSON/TypeScript records plus Markdown/MDX for long text. A repository interface exposes validated public data to the application. Private material is excluded from the build input; a client-side `visibility` flag is not a security boundary.
2. **Domain logic** owns graph relationships, search, project metadata, preference persistence, provider normalization, and navigation actions without importing presentation components.
3. **Presentation** consumes domain interfaces. An experience registry maps `immersive` and the future `alternative` key to a presentation. Both receive the same application services and route data.
4. **Rendering** isolates Canvas/WebGL engines from React route content. Share renderer lifecycle/context where practical; suspend and dispose resources on route changes, tab inactivity, and quality changes.

### Routing and experience preference

Use canonical content paths such as `/knowledge/operating-systems` and `/lab/snowflake-generator`. A root entry decision is only for the root route when no preference is saved. Store the chosen experience and sound preference locally; provide a persistent switch. A direct content URL resolves immediately and uses the saved experience (defaulting to immersive if there is no preference), never requiring the portal first. Browser back/forward is the source of truth for route changes; graph selection synchronizes to the URL.

Keep the alternative presentation selectable but visibly marked as awaiting its future design direction. Its initial state should offer a neutral, accessible content view or a clear “design pending” explanation, rather than a fabricated final aesthetic.

### Content and graph contracts

Start with a validated local content repository; do not add a database or server until publishing/editing needs justify one. A graph node should include the brief's `id`, `slug`, `title`, `category`, `type`, `description`, `status`, `tags`, optional `contentPath`/resources/metadata, timestamps when known, and an explicit public/private source boundary. Edges have `source`, `target`, `relationshipType`, `weight`, and optional description. Projects, notes, resources, profile facts, and provider snapshots use separate typed records with graph links by stable ID.

Validate duplicate IDs/slugs, missing targets/content, invalid relationship types, malformed project runtimes, and accidental private-content inclusion during the build. The renderer receives deterministic node positions/layout inputs; it must not randomize the entire graph on each visit. Begin with the Universe layout. Add other views only when there is real content to show.

### Rendering and interaction

- The temporary home visual is an abstract, layered ASCII field—not a face—and remains replaceable by the later personal photograph. Use a renderer interface so a Canvas 2D implementation can be replaced by a WebGL character-atlas renderer without changing its controls or image-processing pipeline. Render a dense field from a small glyph set/atlas, with luminance-controlled density, dim technical-text bands, occasional higher-contrast glyphs, and restrained green illumination. Pointer response is a bounded local field (brightness, displacement, character substitution, one soft ripple), not a screen-wide distortion. Do not imply a single photograph contains true 3D geometry.
- Build the environment as three visual layers: background/ambient field; principal content visualization (ASCII, graph, timeline, or matrix); and a crisp HTML control/label layer. Preserve large black regions and careful alignment around dense visual data. A restrained CRT/grain treatment is optional and must never reduce text legibility.
- The core graph is a semantic network with meaningful clusters, varied relationship types, selected paths, sparse labels, fine edges, and depth cues. It must not read as generic glowing spheres. Nodes/edges derive from real content; density is managed by semantic zoom, filtering, clustering, and progressive label reveal.
- Graph navigation retains semantic HTML/list/search fallback, keyboard selection, touch support, and a reduced-motion transition. The spatial renderer is enhancement, never the only route to information.
- Implement a renderer/view registry over shared data: Universe network first; then Anatomy, Timeline, Matrix/Calendar, and relationship/Activity views as their real data is available. Each view declares its projection/layout, encodings, interactions, and accessible fallback. Do not fabricate timelines or activity heat.
- Use one active WebGL visualization at a time where possible. A lightweight minimap shares graph data and navigation state but can use Canvas 2D. Avoid keeping several expensive WebGL contexts alive. Add semantic zoom and stable seeded layout before camera choreography.
- Cinematic navigation is stateful and interruptible: focus node/path, dim unrelated content, translate/scale camera, crossfade to dossier, preserve graph pose and URL. Reduced motion uses a short opacity/selection transition. The bottom-left minimap remains a real interactive view with an explicit expand/zoom-out action.
- Respect `prefers-reduced-motion`, pause animation while hidden, provide automatic/low/medium/high quality, and handle WebGL initialization failure with the accessible graph view.
- Audio is opt-in, off by default, starts only after user action, and has persistent play/pause, mute, and volume controls.

### Rendering technology boundaries

| Layer | Preferred technology | Use it for |
|---|---|---|
| Layout, navigation, controls, panels, labels, dossiers | React + semantic HTML + CSS | Crisp compact UI, keyboard/focus behavior, responsive layout, borders, typography, state labels |
| First ASCII prototype and minimap | Canvas 2D | Character grid, image luminance sampling, pointer field, small graph overview, broad device support |
| Dense interactive ASCII field | WebGL2 shader + glyph atlas, introduced only after profiling | Thousands of glyph cells, per-cell brightness/displacement, efficient pointer ripple, optional audio modulation |
| Spatial graph and dense relationship plots | WebGL via Three.js/React Three Fiber, with instancing/batched geometry | Depth, camera movement, GPU-rendered edges/nodes, large point/line fields |
| Timeline, calendar/matrix, vector annotations | Canvas 2D first; SVG for small accessible diagrams | Large repeated marks, zoomable grids, axis labels and small graphs; semantic text remains in HTML |
| Local glow/noise/scanline | CSS or a single compositing shader | Very low-intensity atmosphere only; omit on low-power/reduced-motion settings |

Do not use thousands of DOM glyph spans or HTML elements for graph edges. Do not introduce shader effects before a representative ASCII density benchmark demonstrates a need. Keep shader inputs/data separate from route state and content.

### External data and privacy

Provider adapters normalize data into versioned snapshots with `source`, `updatedAt`, and freshness/status metadata. Public pages consume a checked-in/build-generated snapshot first; a provider failure leaves the last good snapshot visible with its age. Start with Codeforces' public API if configuration is supplied. Treat LeetCode as best-effort/manual snapshot because a stable public API is not guaranteed. GitHub uses public data or build-time retrieval; no secret token ships to the browser. No fabricated stats, private activity, analytics, or visitor fingerprinting.

### Snowflake Generator integration decision

The existing app has three modes: mirror drawing, deterministic recursive procedural generation, and a Reiter-style growth cellular automaton. The Python models are intentionally separated from Pygame UI, which makes a browser port feasible. Recommended implementation order:

1. Preserve the desktop project as its own source of truth and link to it from the project page.
2. Port the pure procedural geometry/symmetry path first to TypeScript; use the existing seeds/config examples as parity fixtures.
3. Port the growth model in a Web Worker using typed arrays so simulation does not block navigation or the UI. Compare fixed seeds, parameters, and step counts against Python snapshots before claiming parity. Document the model's own limitation: it is a visual Reiter-style model, not atmospheric physics.
4. Port mirror drawing and shared export after the first two modes demonstrate the project runtime contract. Do not embed a Python desktop/Pygame runtime in the page as the default plan.
5. Add release downloads only when actual versioned artifacts and tested platform support are verified. The neighboring directory has example images and local exports, but no release evidence was found.

Host each project as an isolated React/canvas module or sandboxed iframe only when its dependency/security profile requires isolation. Never run arbitrary project code. A failing demo must be contained by its own error boundary.

## Decisions and open discovery

| Topic | Decision | Notes / Revisit when |
|---|---|---|
| Hosting | **Cloudflare Pages** (Free plan, GitHub-connected static build) | Selected over Cloudflare Workers Static Assets for Phase 3.3 because Pages directly provides a flat `<project>.pages.dev` URL (`snyrxm.pages.dev` preferred), zero-config SPA fallback to `index.html`, unlimited free static requests/bandwidth, and native `main` production + `dev`/PR branch previews without maintaining a Worker script. Future dynamic APIs or scheduled Codeforces sync can use Pages Functions, a companion Cloudflare Worker with Cron Triggers, or a scheduled GitHub Action without changing the frontend architecture. |
| Content storage | Validated local records + Markdown/MDX | Content volume/editor workflow justifies a CMS or database |
| Graph | Shared typed nodes/edges; deterministic Universe first | Actual graph size and device performance are measured |
| Alternative experience | Extension point only | Manas supplies references and direction |
| Portrait | Abstract temporary field | Manas supplies the exact image to use |
| Statistics | No public values before source/usernames and data are verified | Codeforces public snapshot active; LeetCode uses manual fallback on HTTP 403 |
| Snowflake browser build | TypeScript port, worker for growth model | Source parity and mobile performance are demonstrated |

## Initial quality gates

Each delivered phase should include a production build, type check, focused tests, and an interaction/accessibility/performance review appropriate to that phase. Content validation must be repeatable locally and in CI. Direct links, keyboard controls, reduced motion, audio opt-in, WebGL fallback, and public/private build separation are release gates—not future polish. Deployment is complete only after the configured host serves both root and direct content URLs successfully.

The visual review should compare actual browser captures with the design principles in `DESIGN_SYSTEM.md` and `REFERENCE_ANALYSIS.md`: charcoal-black negative space, dense but legible character texture, low-saturation green accents, compact aligned controls, meaningful data marks, and restrained motion. Review at desktop and mobile sizes and at low graphics quality; do not optimize for screenshot similarity at the expense of navigation or readability.
