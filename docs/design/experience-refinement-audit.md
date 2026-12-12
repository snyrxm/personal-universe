# Phase 4.5B — independent experience audit

12 December 2026. Evidence: three supplied screen recordings inspected through timestamped local frames, five supplied Mindcorpus screenshots, both supplied analysis contact sheets, repository source at `f76f941`, and live Mindcorpus page. The Cloudflare visual-redesign and production URLs failed in the web text inspector but loaded successfully in headless Chromium; baseline screenshots were captured from both live sites.

## Confirmed observations

| Area | Evidence | Consequence |
| --- | --- | --- |
| Global graph disappears during selection | Latest recording 00:36–01:36 and `Organism.layout`: `neighborhood(id)` replaces the prior five-root scene with a focus and immediate neighbors. | The visitor loses an enduring spatial map; every level appears to be a new illustration. |
| Topic positions change with focus | `anatomy.anchors(id)` places the selected record at `(0, .2, .35)` and arranges neighbors in new rings. | A previously seen topic has no stable location; camera orientation cannot preserve a mental map. |
| Minimap is local and sometimes invents connections | `LivingMap` calls the same `neighborhood/anchors` functions; its global state draws every possible pair of roots. | It is not a full-dataset map and some displayed global lines are not actual relationships. |
| Network flattens when orbited | Latest recording around 01:12–01:36. Current domain hubs occupy a shallow, regular arrangement and each local neighborhood is primarily a ring. | Rotation can turn a useful radial view into an edge-on line. |
| Node texture overwhelms topology | Latest recording 00:40–01:40; `Organism` distributes 48,000 particles among as few as three to five visible records and draws 28 segments per edge. | Large luminous balls and bundled strands obscure which records and edges are real. |
| Hero image has limited structural evolution | Latest recording 00:00–00:14; `Organism` uses one target formation and applies a low-amplitude shader sway. | The artwork responds subtly, yet remains the same silhouette over time. |
| Home sequence feels segmented | Latest recording 00:12–00:36. The dark hero abruptly gives way to pale project and statistics sections with standard cards and button rows. | The project and data feel like separate landing-page blocks. |
| Simulator loading causes a composition gap | Latest recording about 01:44–02:08: gallery appears beneath a short loading placeholder before the workspace arrives. | The primary work surface jumps into place after gallery content is already readable. |
| Graph controls contain dead logic | `ExploreView` Fit map handler takes two branches that invoke the same action. | The code obscures expected camera behavior; fit should act consistently. |
| Search is a usable alternative | `ExploreView` exposes all topics in a searchable list; route state supports direct topic URLs and back/forward. | Preserve this accessible path as graph rendering is changed. |
| Snowflake config export fails | Browser test clicks “Save config .json” and the UI reports “Only procedural and growth specimens can be imported.” `specimen()` omitted the required `mode` property. | Browser configs could not be downloaded until the mode was added to the export object. |
| Existing Snowflake browser harness uses old control labels | `review/snowflake/browser.cjs` waits for “Download specimen,” while the redesigned UI labels it “Save config .json.” | The old harness times out; an integrated test matching the current public UI is required. |

## Suspected issues to verify in browser

- Physical-device rendering cost and input latency when orbiting the graph. Headless Chromium measurements alone do not establish mobile GPU behavior.
- Label collisions after deep focus: source positions all local labels, but the recording alone does not establish frequency across viewports.
- WebGL fallback discoverability: source inserts a text message while Search lives elsewhere in the UI; verify keyboard access and viewport behavior.
- Touch picking and scroll conflicts: source uses pointer events but no physical-device evidence exists.
- Browser history may restore the selected topic without the same camera pose; verify direct entry and back/forward after camera changes.

## Reference interpretation and design direction

The first reference recording (00:00–00:36) demonstrates an editorial rhythm: artwork receives most of the first viewport, typography carries large scale, and later sections vary their composition. The second recording (00:00–02:36) shows several different information geometries—radial, timeline, anatomical, network and dense map—within one restrained control language. The latest recording (02:30–03:02) makes the gap clear: the reference's particles have directional flow and the typographic composition is bolder, while our hero and atlas are relatively static and uniformly sized. These are principles for original work, not source assets to reuse.

The direction for this project is **one persistent atlas with a changing spotlight**. All canonical topic positions and all real edges exist in one stable 3D coordinate system. Selection changes emphasis, labels and camera target, never topology. The root view shows a distributed five-domain volume; the active topic remains tied to its parent and the rest of the atlas. The homepage uses the same domain palette to evolve a separate computational artwork through a small set of stable particle formations. Project pages use actual Snowflake specimens as visual material. Interface surfaces remain neutral and lightweight so the art and real information carry the color.

## Engineering order

1. Build a pure, deterministic 3D layout over canonical IDs and real relations. Make coordinates independent of selection and insertion order. Verify depth, non-overlap and insertion stability.
2. Render all records and edges in one long-lived scene. Update emphasis in place. Separate node picking from labels and reject drag as click.
3. Animate camera target and distance without rearranging points. Expose fit/focus/zoom and camera state to the minimap. Avoid forcing camera orientation on each selection.
4. Project the same immutable coordinates into a full-graph minimap; show selected path and camera direction/focus region. Keep an accessible list for exact topic selection.
5. Refine homepage composition and continuous artwork after the atlas is sound. Reserve simulator workspace dimensions and improve project/gallery presentation without touching mathematical models.
6. Validate visual evidence across routes and viewports, interactions, performance, accessibility, exports and scientific parity before a feature-preview push.

## Design and performance constraints

No synthetic knowledge edges or invented activity. A visual origin may be used only as a nonselectable spatial cue. The main graph should use stable GPU buffers and update color/size attributes on focus change, with at most a modest fixed particle detail budget. Labels should be camera-aware, prioritized, and collision-tested in screen space. Rendering should stop while hidden or offscreen, honor reduced motion, and leave search/list access available without WebGL. Future Personal Studio records may influence visual attributes, but topic IDs and layout remain separate from activity or mastery claims.
