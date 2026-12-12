# Personal Digital Universe — Implementation Roadmap

This sequence favors a visually faithful, small, complete and maintainable immersive core. The larger feature list in the brief is a long-term direction, not a single release commitment. Establish the visual system and rendering benchmark before adding breadth; do not begin all phases at once.

## Phase 3 delivery — knowledge and activity

The approved organism now supports a five-domain curriculum, linked educational resources, personal progress records, topic dossiers, time-series charts, activity calendars and cached competitive-programming data. Codeforces retrieval and a manual LeetCode import path are available. Production hosting is live on Cloudflare Pages (`https://snyrxm.pages.dev/`); automated scheduled refresh remains pending. The laboratory, audio, GitHub, garden and alternative presentation remain on the longer-term roadmap below.

## Phase 0 — Discovery and decisions

- [x] Inspect target workspace and neighboring Snowflake Simulator.
- [x] Review the live Mindcorpus site and seven supplied screenshots.
- [x] Review seven supplied screenshots and map their visual/interaction patterns to implementation requirements.
- [x] Record revised rendering architecture, design system, and reference analysis.
- [x] Identify the actual deployment repository (`snyrxm/personal-universe`, private) and select hosting architecture (Cloudflare Pages).
- [x] Complete Cloudflare Pages deployment (`https://snyrxm.pages.dev/`) and verify direct-route SPA support on the live host.
- [ ] Receive portrait and alternative-experience references only when those phases need them.
- [ ] Confirm public profile facts, service usernames, project source attribution, and which personal data may be published before adding them.

**Exit:** implementation repository/hosting constraints are known; initial public content can be verified. The portrait and alternative references do not block foundation work because the placeholder and presentation adapter are explicit.

## Phase 1 — Visual foundation and first visit

- Establish React/TypeScript/Vite build, route handling, design tokens from `DESIGN_SYSTEM.md`, shared app shell, and content contracts.
- Implement the entry portal, experience preference, persistent switch, sound opt-in, and neutral alternative placeholder.
- Build the immersive full-viewport home with a clearly labeled abstract ASCII field: dense character texture, luminance hierarchy, dim technical-text strata, subtle green illumination, pointer-reactive local disturbance, and large intentional black regions. Keep the portrait input replaceable.
- Establish a compact instrument-style control rail and floating settings panel. Prioritize precise spacing, thin rules, tiny readable labels, and restrained selected states over cards or oversized controls.
- Benchmark Canvas 2D ASCII density and interaction on representative desktop/mobile hardware. Introduce a WebGL glyph-atlas path only if Canvas misses the chosen frame-time/readability target.
- Ensure direct paths resolve, browser navigation works, and basic content is usable without WebGL.
- Add initial docs: README, architecture, roadmap, content authoring/validation, and deployment notes as setup becomes concrete.

**Exit:** a visitor can enter, switch/persist experience, explore an original but reference-faithful ASCII environment, open a direct route, use keyboard navigation, and reach a functioning accessible fallback. No unverified biography or statistics appear.

## Phase 2 — Shared content and knowledge universe

- Add validated local node/edge data and Markdown/MDX detail content.
- Seed only confirmed facts; mark proposed topics as planned/exploring only when confirmed by Manas.
- Implement content validation, search, category/status filters, and semantic graph data contracts.
- Deliver the deterministic 3D Universe graph with fine relationship lines, cluster structure, selective labels/metadata, depth, controlled motion, and semantic zoom. Avoid generic spheres-and-lines styling.
- Provide accessible list/search alternative, touch/keyboard controls, stable positions, and adaptive quality.
- Implement selected-node URL synchronization and browser back/forward.

**Exit:** graph is driven by real structured content, stable between visits, searchable without 3D, and shareable by canonical node URL.

## Phase 3 — Spatial reading and graph continuity

- Add reduced-motion-aware node transitions and detail dossiers.
- Add lightweight interactive minimap with related-node navigation and return-to-graph action.
- Implement the cinematic focus transition: path illumination, unrelated-content fade, camera approach, dossier reveal, and reverse zoom-out; ensure interruption and reduced-motion paths.
- Preserve camera/filter state, bookmarks, and exploration history locally.
- Add more graph modes only where actual dated/relationship data supports them; never invent timeline or heatmap activity.

## Phase 3b — Data visualization family

- Add Anatomy as an abstract spatial arrangement of confirmed knowledge clusters, not a literal body diagram.
- Add Timeline/Calendar views only for dated projects, notes, or milestones with verified timestamps.
- Add Matrix and relationship plots for actual connection/type/weight data, with clear axes, labels, and filters.
- Share view controls and data encodings; switch layout without rebuilding content or navigation state.

**Exit:** each view expresses a distinct structure and has real data, keyboard-accessible controls, and a useful non-WebGL fallback.

**Exit:** a complete graph → node → related node → graph journey works with URL, keyboard, touch, and reduced-motion support.

## Phase 4 — Laboratory and Snowflake Generator

- [x] Add typed project registry, project detail pages (`/laboratory`, `/laboratory/snowflake`, `/laboratory/snowflake/dossier`), runtime contract, isolation/error boundary, docs, and only available actions (`feature/laboratory`).
- [x] Ship existing desktop project information, source archive links, and curated specimen gallery with verified provenance.
- [x] Port deterministic procedural generation and geometry to TypeScript with Python parity fixtures (`feature/snowflake-generator`).
- [x] Port growth simulation to a Web Worker with typed arrays, bounded work per frame, seeded reproducibility, and model parity checks.
- [x] Add drawing mode and PNG/SVG export after simulator interaction and export behavior are established.
- [x] Expose downloads only for real, verified files (`mirror_drawing.svg`, validated specimen `.json` configs, and source `.zip`); state clearly that packaged desktop binaries are unavailable.
- [x] Complete Phase 4.5A full visual redesign & UX overhaul (`feature/visual-redesign`: neutral `#000`/`#FFF` design system, `Geist`/`JetBrains Mono` typography, scrollable editorial homepage, `manas` nav & mobile menu, multi-domain 3D constellation network, coordinate minimap, light editorial dossiers, and Snowflake Generator studio overhaul).
- [x] Complete Phase 4.5B feature-branch refinement (`feature/experience-refinement`): persistent ID-stable 3D atlas for all 260 canonical records, actual-edge minimap and camera focus, evolving home field, more editorial project/gallery presentation, verified activity calendar, Snowflake loading-space reservation and config-export regression fix. See `docs/design/experience-refinement-handoff.md` for checks and limitations.

**Exit (on `feature/experience-refinement` preview, pending release approval):** The global graph remains present through deep topic selection, Snowflake scientific parity remains intact, and project/artwork compositions have been refined. Personal Studio, physical-device tuning and production release remain pending.

## Phase 4.5C.1 — UI-001 pointer polish

- [x] Fix hero particle pointer tracking across headings, supporting copy and buttons; preserve scroll and button behavior, and ease pointer recovery when leaving the hero.
- [x] Pass focused browser regression, TypeScript and production build; user manually accepted the visual response on the feature preview.
- [x] Release as `v0.4.1`; keep the original WIP branch as an archival reference.

## Phase 5 — Personal content and audio

- Add digital garden, research/interests, creative archive, collections, public profile, and Now page using the shared content repository.
- Add opt-in audio engine and Listening Room only after tracks/rights/links are provided.
- Keep private records out of generated bundles and public search.

**Exit:** new content can be added by editing documented records/templates, with schema validation and graph links, without renderer changes.

## Phase 6 — Verified external activity

- Add configurable Codeforces, LeetCode snapshot/manual import, and GitHub adapters.
- Add build-time refresh, cache metadata, last-successful update, failure fallback, and secret handling.
- Show only real/cached sourced data and label snapshot age.
- Add activity timeline/heatmap only where timestamps and records are available.

**Exit:** provider failure does not break the site; every figure carries a source and freshness signal.

## Phase 7 — Advanced exploration

- Add command palette, controlled terminal commands, explorer mode, additional layouts, and algorithm demonstrations.
- Ground demonstrations in reusable modules embedded in related content.
- Consider an AI knowledge assistant only after public/private separation, retrieval boundaries, cost, and user value are established.

**Exit:** each feature has working commands and navigation actions; no shell execution, fake output, or ungrounded AI claims.

## Phase 8 — Alternative presentation

- Wait for design references and direction.
- Implement a genuinely distinct presentation over the same routes, content contracts, providers, and services.
- Validate parity of canonical URLs and feature access; do not duplicate business logic or content.

**Exit:** visitors can switch between both presentations on any shared content without losing identity or functionality.

## Phase 9 — Optimization and deployment

- Profile desktop and mobile; tune semantic LOD, graph stabilization, lazy loading, resolution, renderer disposal, worker scheduling, and asset size.
- Review accessibility, security, direct-route hosting, browsers, and reduced-motion behavior.
- Document environment variables and cache refresh; verify the actual configured deployment at the intended URL.

**Exit:** release gates pass on representative devices, and both root and deep links work on the live host. No deployment claim before verification.

## Per-phase delivery checklist

- Production build and type checking succeed.
- Focused tests cover changed domain logic and critical navigation.
- Browser interactions and direct URLs are inspected.
- Keyboard, screen reader semantics, reduced motion, mobile, and fallback behavior are reviewed.
- Performance is checked for any graph, canvas, worker, audio, or external-data changes.
- Docs and limitations reflect what is actually implemented.
- No dead controls, fake statistics, broken links, accidental private content, or unverified download claims.
- Visual review checks reference principles rather than copied assets: density with legibility, controlled green illumination, compact alignment, black negative space, and restrained motion.

## Phase 4.6A — Personal Studio data architecture

- [x] Document current static data boundaries, proposed Pages Functions + D1 architecture, schema, migrations, auth, APIs, visibility, graph contract, history, backup/recovery, free-tier feasibility, security tests and implementation sequence.
- [x] Keep Studio scope intentionally plain: fast private-first activity entry, searchable topic selection, records table, edit/delete and validated bulk entry; public site owns expressive visualization.
- [ ] Confirm Access identity/hostname and D1 account quotas before implementation.
- [ ] Build local schema and migration tests, then authenticated APIs against synthetic preview data.
- [ ] Usability and privacy acceptance before provisioning production storage or migrating personal data.

**Exit:** private data is server-side only; every API path is independently authorized; preview is isolated; restore and visibility downgrade are tested. No production resources were provisioned in Phase 4.6A.
