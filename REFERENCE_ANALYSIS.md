# Mindcorpus Reference Analysis

These seven user-supplied screenshots are treated as references for visual principles and interaction patterns. The goal is to apply those principles to Manas's own data and identity, not to reproduce the brand, exact compositions, labels, or assets. The live [Mindcorpus site](https://mindcorpus.org/) was also inspected for broader interactions.

## Screenshot-by-screenshot mapping

| # | Screenshot | Observed visual/interaction pattern | Project requirement |
|---|---|---|---|
| 1 | `ChatGPT Image Dec 10, 2026, 02_22_39 PM.webp` | Nearly black full-screen composition; low green atmospheric illumination; small top navigation; a dense human-shaped field made from technical characters; large open black margins and a compact wordmark-like anchor. | Immersive home uses an abstract data/ASCII shape until the user's portrait arrives. A compact top/edge navigation layer sits over the field. Character density, not bright color or oversized UI, defines the visual identity. Use original site identity and do not approximate the Mindcorpus wordmark. |
| 2 | `ChatGPT Image Dec 10, 2026, 02_22_44 PM.webp` | Same character-based subject with changed glyph texture and distribution; the structure reads through density and tone rather than a flat image. | Make glyph ramp, pattern/character set, sampling resolution, contrast and brightness configurable. Support transitions between character modes without changing the source image or main renderer. |
| 3 | `ChatGPT Image Dec 10, 2026, 02_22_47 PM.webp` | A localized, multicolor cursor-like disturbance crosses the otherwise monochrome glyph field; surrounding ASCII remains subdued. | Cursor field acts locally: brighten, displace or recolor nearby characters and propagate a restrained ripple. Keep domain colors optional and muted; avoid a global neon wash. |
| 4 | `ChatGPT Image Dec 10, 2026, 02_22_51 PM.webp` | Sparse desktop instrument UI around an anatomical/neural arrangement; compact left navigation and a dense floating settings panel; central form composed of many fine marks and labels. | Add an Anatomy visualization mode for knowledge clusters and cross-domain structure. Use aligned compact controls, small labels, fine marks, real controls, and a clear inspector. The anatomy is an abstract knowledge topology, not a literal body or copied shape. |
| 5 | `ChatGPT Image Dec 10, 2026, 02_22_55 PM.webp` | A horizontal time-oriented visualization with layered bands/strata, labels, and many crossing relationships; large central canvas with restrained side controls. | Timeline/relationship view can align real dated projects, learning notes, interests, and milestones into bands, with edges showing connections across time. Require verified dates. Add zoom/filter/selection; do not fill empty years with invented activity. |
| 6 | `ChatGPT Image Dec 10, 2026, 02_22_59 PM.webp` | A year-by-year calendar or activity matrix with sparse early cells and denser recent cells; compact date labels and a persistent left control column. | Matrix/Calendar view encodes sourced dated events or counts with a readable time scale and filtering. Do not publish a heatmap unless underlying timestamps are real. Keep a list/table fallback for exact values. |
| 7 | `ChatGPT Image Dec 10, 2026, 02_23_03 PM.webp` | A multi-series relationship plot with long paths, small labels, axis structure, and selected regions emphasized; graph marks span broad space without becoming a card grid. | Add a relationship/trajectory plot for connected topics, projects, and recorded events. Axis/series meanings must be explicit; selected relationships brighten and unrelated traces recede. Implement only where meaningful numeric or temporal dimensions exist. |

## Cross-reference principles

1. **Visualization is the focal content.** Controls are present but compact. The graph/ASCII canvas receives most of the visual weight.
2. **Density comes from structure.** Glyph fields, points, paths, and labels represent an image, knowledge relation, or recorded event. Do not create decorative random data.
3. **Black space is part of the layout.** Keep clear breathing room around the main form and panels; do not fill every pixel with texture.
4. **The interface is instrument-like.** Use small monospace labels, thin rules, precise alignment, compact settings, and floating inspectors where appropriate.
5. **Motion is localized and purposeful.** Pointer activity, selected paths, view transitions, and optional audio response should be subtle and controllable.
6. **Multiple views share data.** Anatomy, timeline, matrix/calendar, relationship plots, and Universe are projections of shared nodes, edges, and sourced events—not separate content systems.

## Proposed realization

- Start the ASCII field in Canvas 2D with an image-to-luminance sampling pipeline and a small font/glyph atlas. This supports an abstract placeholder now and a replaceable photo later.
- Prototype a spatial knowledge graph with batched Three.js geometry and instanced nodes; use a glyph atlas for selected labels/character textures rather than one DOM element per mark.
- Use Canvas 2D for large timeline/calendar/matrix marks and SVG/HTML for smaller axis diagrams and accessible labels. Keep readable text outside the graphics layer where possible.
- Use semantic HTML/CSS for nav, inspectors, tools, and dossiers. Use CSS for thin rules, spacing, responsive layout, focus states, and at most a subtle low-cost atmosphere. Do not CSS-filter a full viewport with expensive blur stacks.
- If Canvas 2D cannot hold the target density/frame rate on representative devices, upgrade the ASCII field to WebGL2 with a glyph atlas and shader-based per-cell brightness/displacement. Add an optional single low-cost post-process only after profiling.
- Share one active heavyweight WebGL renderer between home/graph modes where practical. The minimap and timeline can remain Canvas 2D. Dispose or suspend renderers on route changes, hidden tabs, quality changes, and unmount.

## Live site notes

The live site exposes a skippable intro and keyboard-oriented phase navigation, and its information architecture separates features, tutorial, questions, and research material. For this project, that supports a fast-to-skip entry, compact controls, and direct access to content. Its branding, text, narrative, and visual assets are not to be reused.
