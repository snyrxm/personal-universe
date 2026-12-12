# Phase 4.5B — experience refinement handoff

12 December 2026 · `feature/experience-refinement` · feature preview only. See [the independent audit](experience-refinement-audit.md) for reference findings and confirmed defects.

## Visual direction

The site is an editorial computational art exhibition backed by real knowledge and project data. The approved `manas` wordmark and “Explore what I've done.” heading remain. Neutral interface surfaces separate from the five domain colors. The home opens with large fixed-line typography and a field that travels between four connected formations, followed by a large Snowflake artwork presentation, the 260-record map, and a compact 84-day view of verified Codeforces first-solve events. Project catalogue and specimen gallery now give artwork more space and remove the former bordered-card rhythm. No reference assets or personal claims were copied or invented.

## Atlas architecture

- `atlasLayout.ts` maps each canonical ID and parent to one deterministic 3D point. Five primary domains have fixed volume anchors. Each descendant receives a seeded unit direction and depth-scaled radius relative to its parent. Coordinates are independent of selection, record order, and the insertion of unrelated children. New roots get a deterministic fallback anchor. The layout consumes the current dataset length rather than a hardcoded 260.
- `KnowledgeField.tsx` owns one WebGL scene, one canvas, one point buffer for actual topics, one small attached decorative satellite buffer, and real relation line segments. Selection updates existing color/size/alpha attributes. It does not rebuild geometry or change topic coordinates. A selected topic, ancestors, children, and related records receive ranked emphasis; unrelated records stay dimly present.
- OrbitControls handles drag/pan/zoom. Pointer movement beyond a click threshold is rejected as selection. Focus moves the camera target and eye over time without changing the user's viewing direction. Fit and zoom act on the same camera. Camera state survives the component's route unmount in memory; a reload restores focus from the canonical URL, but not arbitrary prior orientation.
- `LivingMap.tsx` projects the same canonical 3D layout into an XY overview. It displays all actual topics and real edges, the selected ancestry, camera target/direction, and an **approximate** focus circle. The select list and topic search give an exact alternative to tiny SVG nodes. The minimap remains an overview projection, not a literal 3D camera frustum.
- Labels are positioned from camera projection and ranked by selected node, ancestry, children, hovered node, roots, and nearby records. A screen-space collision pass limits overlap. Search, topic list and dossiers remain available if WebGL creation fails.
- Later Personal Studio data should join by topic ID as a separate activity table. It may drive optional visual attributes such as recorded recency or self-reported stage, with an explicit source. It must not mutate canonical topology or equate time spent with mastery. New topic IDs can be laid out without moving existing ones; deleting/reparenting a node changes its own descendant subtree. Auth, private records and historical layouts are outside this phase.

## Artwork and project behavior

The homepage retains the existing GPU particle engine but gives each stable particle index four deterministic target positions. CPU interpolation carries particles between formations about every 7.6 seconds; pointer forces create local movement and recover. The home renderer pauses when offscreen or when the document is hidden and respects reduced motion. The approved personal image-to-ASCII path is unchanged.

Snowflake Generator remains lazy-loaded. Its Suspense fallback reserves a 720px work area to reduce layout shift. Draw, Generate and Grow crystal modes and mathematical engines are unchanged. A pre-existing config export regression was fixed by including the required `mode` field. Homepage artwork is a static verified specimen preview; the simulation code is not loaded on home. Project and scientific dossiers preserve provenance and actual explanations.

## Verification

Commands passed: `pnpm run validate`; Python 3.12 `scripts/test_records.py` (4 tests); `node scripts/test-atlas.mjs` (3 tests); `pnpm run build` (content validation, TypeScript, Vite); `node scripts/test-snowflake.mjs` (38 reference groups); `review/experience.cjs`; `review/routes.cjs`; and `review/snowflake/integrated.cjs`. The existing `review/snowflake/browser.cjs` is stale against the redesigned public control labels and times out. Current integrated browser export coverage saved procedural/draw SVG, procedural/growth PNG, and procedural/growth JSON, with zero page errors. Pillow and XML parsing verified two 2048px PNGs and two structurally valid SVGs. The mathematical engine was not rewritten.

`review/experience.cjs` navigated Global → Computer Science → Database Management Systems → Index Structures and back/forward, with 260 minimap nodes and the same canvas throughout. It also checked that orbit dragging does not select a topic, direct entry to Crystal Growth, and Projects → Snowflake Generator → Crystal Growth navigation. `review/routes.cjs` checked home, project, Snowflake modes, gallery, dossier and mobile routes; confirmed no simulator chunk on home, 84 verified activity cells, a 720px loading workspace, worker count returning from one to zero on exit, and no horizontal overflow at 390px. Screenshots are in ignored `release/experience-review/` and were inspected locally.

Headless Chromium at 1440×900 measured 101ms navigation-to-label-layer, 19ms select-to-URL, and 16.7ms median/95th-percentile `requestAnimationFrame` spacing across 120 frames. These are headless timing and route metrics, not physical-device rendering or paint measurements. The main JS chunk is 883.23kB minified / 239.22kB gzip, versus approximately 864kB before this phase; Snowflake remains a 36.81kB lazy chunk plus a 12.13kB worker. Bundle splitting beyond the laboratory remains a future optimization.

No horizontal overflow was observed at 1920×1080, 1440×900, 1280×800, 1024×768, 780×840 or 390×844 in headless Chromium. Keyboard search/list and minimap topic select remain available, and labels/actions have focus semantics. Firefox, Safari/WebKit, physical touch devices, screen-reader output and browser zoom were not verified in this run. Closely spaced SVG minimap nodes can overlap as click targets; its topic select and search are the dependable alternatives. Sparse dossier copy and limited verified personal history remain content limitations.

## Preview and release boundary

Push this feature branch, verify the Cloudflare check and live alias, then ask for visual review. Do not merge to `dev` or `main` or change production without approval. The alternative experience, Personal Studio, full historical learning map, audio, and additional personal content remain later work.
