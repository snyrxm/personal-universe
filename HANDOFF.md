# Apartment portfolio preview

Branch `feature/apartment` based on `origin/dev` at `19adf1b`. Pending owner approval. No production promotion authorized. See README and docs/apartment.md for current routes, sources and controls. Older graph and owner editing work remains in Git.

## Changes

- Replaced src/main.tsx shell with src/apartment (Apartment, Desktop, Music, camera, apartment.css), public/scenes and review/apartment.cjs.
- Retired the graph and activity code under src/core, src/features and src/engines, header, settings, old public content snapshots, sync, graph tests, obsolete styles and Three.js. Updated package.json, pnpm-lock.yaml, scripts/content.py and scripts/test_records.py for the portfolio. The owner API exists only on another branch.
- Updated src/laboratory routing, projects, ProjectPage, ProjectDossier and CSS, removed the old Laboratory catalogue, kept shared Icons and tokens needed by the project. The simulator subtree, specimens, worker and exports are unchanged.
- Updated src/apartment/Music.tsx, src/apartment/apartment.css, review/apartment.cjs, docs/apartment.md and HANDOFF.md for audio-only playback. Minimize preserves playback and Stop unloads the song.

## Local checks passed

- `pnpm install --frozen-lockfile`, `pnpm run validate` (4 scenes and 14 Snowflake assets), `python3 scripts/test_records.py` (3), `node node_modules/typescript/bin/tsc --noEmit`, `pnpm run build`.
- `node scripts/test-snowflake.mjs` (38), `node review/snowflake/integrated.cjs` (6 downloads), `node review/apartment.cjs` with CHROME configured (pointer, keyboard, touch emulation, reduced motion, window controls, return state, simulator and article).
- Rechecked the player with `pnpm run dev --port 5186` and `node review/apartment.cjs` in Chrome. Both viewport runs passed including minimize, frame identity across travel and stop. Manually checked the provider timers in browser captures for all seven Apple Music previews. Aranjuez advanced from 0:05 to 0:12 while minimized through Touch Grass and back. Signed-out playback is preview length. Full subscriber playback was not tested. Physical touch hardware, Safari and Firefox remain untested.

Next step is owner review of the feature preview and recording before any integration.
