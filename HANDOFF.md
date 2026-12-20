# Apartment portfolio preview

Branch `feature/apartment` based on `origin/dev` at `19adf1b`. Pending owner approval. No production promotion authorized. See README and docs/apartment.md for current routes, sources and controls. Older graph and owner editing work remains in Git.

## Changes

- Replaced src/main.tsx shell with src/apartment (Apartment, Desktop, Music, camera, apartment.css), public/scenes and review/apartment.cjs.
- Retired the graph and activity code under src/core, src/features and src/engines, header, settings, old public content snapshots, sync, graph tests, obsolete styles and Three.js. Updated package.json, pnpm-lock.yaml, scripts/content.py and scripts/test_records.py for the portfolio. The owner API exists only on another branch.
- Updated src/laboratory routing, projects, ProjectPage, ProjectDossier and CSS, removed the old Laboratory catalogue, kept shared Icons and tokens needed by the project. The simulator subtree, specimens, worker and exports are unchanged.

## Local checks passed

- `pnpm install --frozen-lockfile`, `pnpm run validate` (4 scenes and 14 Snowflake assets), `python3 scripts/test_records.py` (3), `node node_modules/typescript/bin/tsc --noEmit`, `pnpm run build`.
- `node scripts/test-snowflake.mjs` (38), `node review/snowflake/integrated.cjs` (6 downloads), `node review/apartment.cjs` with CHROME configured (pointer, keyboard, touch emulation, reduced motion, window controls, return state, simulator and article).
- Local Chrome playback progressed on four YouTube uploads and three Apple preview players. Desert Flower continued through the round trip. Availability elsewhere depends on the provider. Physical touch hardware, Safari and Firefox remain untested.

Next step is owner review of the feature preview and recording before any integration.
