# Personal Digital Universe — Design System

**Status:** Visual direction for the immersive experience. Derived from the seven supplied Mindcorpus screenshots; original compositions, labels, data, and identity are required. This is a design specification, not a pixel-level recreation.

## Direction

Design the site as an experimental instrument for exploring a personal knowledge system. The interface is quiet and exact; the visualizations carry the drama. Dense fields of small characters and fine connections emerge from near-black space, with a limited green signal color to indicate focus and activity. Keep significant empty areas so density feels intentional rather than noisy.

Do not use hacker motifs, neon signage, skulls, code rain, terminal wallpaper, or generic cyberpunk decoration. The terminal is one real navigation tool, not the site's identity. Do not reuse Mindcorpus wordmarks, copy, screenshots, or proprietary visual assets.

## Color tokens

```css
:root {
  --void: #030504;
  --surface: #080c09;
  --surface-raised: #0c110d;
  --ink: #d6dfd8;
  --ink-muted: #77877d;
  --ink-dim: #46534a;
  --signal: #91c9a2;
  --signal-muted: #486c55;
  --rule: #202b24;
  --rule-strong: #35443a;
  --focus: #b8e8c5;
  --danger: #c78378;
}
```

- Background is almost black, not pure flat black everywhere: use `--void` as the base and `--surface` for restrained panel separation.
- Main text is warm off-white; metadata and inactive edges are low-contrast green-gray, while still passing contrast requirements at its rendered size.
- Green marks selected/active/fresh states. Avoid broad green gradients; use a local low-opacity halo around a selected point or pointer interaction.
- Additional domain hues may distinguish data categories in a visualization, but remain desaturated and are never the only indicator of meaning.

## Typography

- Primary: IBM Plex Mono or Geist Mono. Use a locally hosted, licensed subset where feasible; provide a system monospace fallback.
- Dense visualization labels may use small text, but essential controls/content must remain comfortably readable and scale up on narrow/touch layouts.
- Use three functional scales: `12–13px` utility/metadata, `14–16px` body/control labels, `20–32px` page/node titles. At mobile widths, preserve readability rather than shrinking metadata indefinitely.
- Use tabular numerals for timestamps, counts, ratings, and coordinates. Uppercase micro-labels and IDs are for metadata only, not paragraph text.
- Maintain line height around 1.45–1.65 for reading; compact control labels can use tighter leading.

## Layout and spacing

- Use a 4px base spacing unit: `4, 8, 12, 16, 24, 32, 48, 64`.
- Desktop visualizations can occupy the full viewport with a compact persistent navigation rail and one contextual floating panel. Keep panels aligned to a consistent edge/grid; avoid scattering unrelated widgets.
- Use 1px rules and square or minimally softened corners. Do not wrap every data item in a card. Separate content with whitespace, hairlines, labels, or aligned columns.
- Controls are small but hit targets remain at least 40–44px on touch devices; the visible glyph can be compact inside the larger target.
- Detail dossiers should be readable and calm, with a large visualization canvas behind or beside content only when it does not compete with reading. Preserve the bottom-left graph minimap in immersive details.
- Entry screens should be brief and skippable. Two experience choices are visually distinct, but the undefined alternative remains neutral and labeled as awaiting its design.

## ASCII and character fields

- Render characters to a fixed/variable-resolution 2D grid; never create one DOM node per character.
- Establish shape with luminance and glyph density: spaces/dots at low signal; punctuation and operators in midtones; denser symbols/letters/digits at high signal. Keep the ramp configurable and the temporary source abstract.
- Mix three controlled strata: low-opacity ambient glyph field; higher contrast subject/structure glyphs; occasional technical labels or number sequences tied to actual data. Do not let random text obscure the shape or imply fake system output.
- Cursor interaction is local and spring-smoothed: brightness lift, small displacement, glyph substitution, and a single soft ripple. Return to baseline quickly. Touch interaction should use tap/drag without requiring a hover-only effect.
- Optional depth is a separate input asset or later estimation stage. A portrait image alone must not be described as true 3D geometry.
- At low quality, reduce grid resolution and turn off ripple/grain. Reduced-motion disables ongoing displacement and auto-pulsing while preserving static density.

## Graph and visualization styling

- Nodes represent published knowledge entities, not decorative particles. Use restrained point/line marks with varied size/weight based on meaningful properties, category, or selected state.
- Edges use several subtle visual treatments by relationship type/weight; selected paths brighten, unrelated edges dim. Avoid drawing every edge at full contrast.
- Use depth through position, perspective, occlusion, and tiny brightness differences; avoid oversized glowing spheres and exaggerated bloom.
- Labels are sparse at overview zoom, increase at topic zoom, and become readable at close zoom. Show metadata near selected/hovered nodes, not all at once.
- Clusters use spatial grouping, faint enclosures/contours, or density fields rather than colored card bubbles. Filters and legend explain the mapping.
- Anatomy view is an original abstract topology of domains. Timeline uses dated records; matrix/calendar cells encode sourced counts or states; relationship plots use legible axes. No invented activity.
- Provide a compact view selector for Universe, Anatomy, Timeline, Matrix/Calendar, and other implemented views. Unavailable views are not exposed as working controls.

## Motion and transitions

- Motion communicates selection, spatial continuity, or live data. Avoid looping background motion that competes with reading.
- Hover/focus response: roughly 100–180ms. Panel/layout changes: 180–280ms. Spatial camera movement: typically 450–800ms, interruptible and skipped/shortened under reduced motion.
- On node entry, brighten the selected neighborhood/path, lower unrelated marks, ease camera toward the node, then reveal dossier content. Preserve camera pose/filter and reverse the motion on return.
- No forced intro animation. Respect `prefers-reduced-motion`; persistent graph state and destination remain accessible if transitions are skipped.
- Sound and audio-reactive movement are opt-in and do not affect text contrast or core navigation.

## Effects

- Glow is localized, low opacity, and used only for active/focus states.
- CRT/grain/scanline effects are optional and extremely subtle; never distort content or reduce contrast. Use one cheap overlay or shader pass, not several layered full-screen filters.
- Avoid glass panels and large gradients. Floating panels should be mostly opaque near-black with a fine rule so controls remain legible over dense imagery.

## Components

- **Entry selector:** name, short introduction, two experience previews, explicit enter actions, optional sound control; no long animation.
- **Navigation rail:** compact destinations, current location, search/command palette, experience switch, audio state.
- **Visualization toolbar:** view mode, filters, quality, reset/view controls; labeled buttons with keyboard focus.
- **Floating inspector:** selected node details, relationship type/weight, metadata, related actions; scrollable and dismissible.
- **Node detail dossier:** title, category/status, authored content/resources; canonical URL; related nodes.
- **Knowledge minimap:** persistent bottom-left overview with active node/cluster and explicit expand/return-to-Universe action.
- **Terminal/command palette:** controlled commands only, real navigation outcomes, history/completion, helpful error states.
- **Status strip:** only actual runtime/data status (e.g. cache age, renderer fallback); no fictional boot logs or fake metrics.

## Responsive and accessible behavior

- At narrow widths, collapse the left rail/panel into a compact drawer or bottom utility strip; maintain visible primary navigation and graph fallback.
- Keyboard users can reach graph nodes through search/list and operate view controls without pointer precision. Provide focus rings using `--focus`.
- Pair color with shape, text, or line style. Ensure small labels meet contrast; if they cannot, reduce density or enlarge them rather than hiding accessibility failures in glow.
- Include screen-reader summaries for visualization state, selection, filters, and result counts. Pause or simplify rendering on hidden tabs and low-power devices.

## Design review checklist

- Does the page feel like a scientific visualization instrument rather than a dashboard or cyberpunk template?
- Is the visual density tied to real image/content/graph data?
- Are labels and controls still readable over the visualization?
- Is green used as a restrained signal, with black negative space preserved?
- Does every animation have a navigation or information purpose?
- Can the user reach the same content when WebGL is unavailable or motion is reduced?
