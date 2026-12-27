# Apartment portfolio production

Branch `feature/apartment` based on `origin/dev` at `19adf1b`. Owner approved production promotion. See README and docs/apartment.md for current routes, sources and controls. Older graph and owner editing work remains in Git.

## Changes

- Replaced src/main.tsx shell with src/apartment (Apartment, Desktop, Music, camera, apartment.css), public/scenes and review/apartment.cjs.
- Retired the graph and activity code under src/core, src/features and src/engines, header, settings, old public content snapshots, sync, graph tests, obsolete styles and Three.js. Updated package.json, pnpm-lock.yaml, scripts/content.py and scripts/test_records.py for the portfolio. The owner API exists only on another branch.
- Updated src/laboratory routing, projects, ProjectPage, ProjectDossier and CSS, removed the old Laboratory catalogue, kept shared Icons and tokens needed by the project. The simulator subtree, specimens, worker and exports are unchanged.
- Updated src/apartment/Music.tsx, src/apartment/apartment.css, review/apartment.cjs, docs/apartment.md and HANDOFF.md for audio-only playback. Minimize preserves playback and Stop unloads the song.

- Kept the desktop interactive at the original wide room framing and removed the zoom button and click-to-enlarge overlay. Updated src/apartment/Apartment.tsx, src/apartment/camera.ts, src/apartment/apartment.css, review/apartment.cjs, docs/apartment.md, README.md and HANDOFF.md.

## Monitor entrance

The first / visit per tab runs the CRT startup, then types the bio above Manas. Later switch presses blank and restore the display. Storage restrictions can cause a fresh boot on reload. Reduced motion shows a brief static log. Changes cover src/apartment/Startup.tsx, Apartment.tsx, Desktop.tsx, apartment.css, review/apartment.cjs and HANDOFF.md.

Passed `pnpm run validate`, `python3 scripts/test_records.py` (3), `node node_modules/typescript/bin/tsc --noEmit`, `pnpm run build` and `node review/apartment.cjs` with Chrome against `pnpm run dev --port 5186`. Verified desktop and emulated mobile startup, reload, switch operation, window preservation and return navigation. Review the entrance in a fresh tab on the feature preview.

## Desktop windows and meadow

Changed src/apartment/{Apartment.tsx,Desktop.tsx,Windows.tsx,Music.tsx,Meadow.tsx,morph.ts,apartment.css}, review/apartment.cjs, README.md and HANDOFF.md. Work lists project folders from the registry. Journal links to the technical article. Contact opens a local email draft. CV awaits a file. One Apple Music frame moves between window styles. Touch Grass holds each image for 8.5 seconds then morphs over 3.6 seconds. CSS handles fallback blending and reduced motion uses manual selection.

Passed `pnpm run validate`, `python3 scripts/test_records.py` (3), `node node_modules/typescript/bin/tsc --noEmit`, `pnpm run build` and Chrome `node review/apartment.cjs` against `pnpm run dev --port 5186`. Local checks with `node release/auto.cjs`, `node release/mail-test.cjs` and `node release/windowmusic.cjs` covered one full cycle in two viewport sizes, mailto encoding and playback through scene changes. Temporary checks use local Chrome. Physical phone testing and delivery through an email client remain manual. Next step is preview review.

## Local checks passed

- Wide view passed `pnpm run validate`, `python3 scripts/test_records.py` (3), `node node_modules/typescript/bin/tsc --noEmit`, `pnpm run build` and `node review/apartment.cjs` against `pnpm run dev --port 5186`. Chrome confirmed unchanged monitor bounds after clicking the glass, returning from Touch Grass and accessing Projects. Inspected 1280×720, 390×844 and 844×390 captures. Physical mobile devices remain untested.

## Earlier checks

- `pnpm install --frozen-lockfile`, `pnpm run validate` (4 scenes and 14 Snowflake assets), `python3 scripts/test_records.py` (3), `node node_modules/typescript/bin/tsc --noEmit`, `pnpm run build`.
- `node scripts/test-snowflake.mjs` (38), `node review/snowflake/integrated.cjs` (6 downloads), `node review/apartment.cjs` with CHROME configured (pointer, keyboard, touch emulation, reduced motion, window controls, return state, simulator and article).
- Rechecked the player with `pnpm run dev --port 5186` and `node review/apartment.cjs` in Chrome. Both viewport runs passed including minimize, frame identity across travel and stop. Manually checked the provider timers in browser captures for all seven Apple Music previews. Aranjuez advanced from 0:05 to 0:12 while minimized through Touch Grass and back. Signed-out playback is preview length. Full subscriber playback was not tested. Physical touch hardware, Safari and Firefox remain untested.

Next step is owner review of the wide desktop on the feature preview before any integration.

## Snowflake and desktop palette release

Owner approved production publication of 6c40854 and bfe8cf3. Updated src/styles/tokens.css, src/apartment/{Windows.tsx,apartment.css} and src/laboratory/{ProjectPage.tsx,dossier.css,laboratory.css,snowflake/simulator.css}. Crystal rendering and export logic remain unchanged.

Passed `pnpm run validate`, `python3 scripts/test_records.py` (3), `node node_modules/typescript/bin/tsc --noEmit`, `pnpm run build`, `node review/apartment.cjs` and `node review/snowflake/integrated.cjs` (6 exports). Local Playwright checks via temporary `node release/home-look.cjs` and `node release/look.cjs` covered the desktop, studio and guide. No overflow observed at 390 or 1280px. The initial Cloudflare check identified dev. Verify the production stylesheet and routes after promotion.

## Approved coffee support release

Manas reviewed and approved the deployed feature/coffee-support preview at 89350af, and explicitly requested production publication. Added an inactive Buy me a coffee button opposite Touch Grass; the payment URL is pending. Exact source tree matches verified preview (except this handoff). Preview checks passed content validation, 3 Python tests, TypeScript, Vite build, Chrome at 1280×800, 390×844 and 320×640, and Cloudflare deployment.

## Coffee support activated

Owner provided https://buymeacoffee.com/snyrxm and requested activating the existing button. Changed only Apartment.tsx and its coffee-link styling. Content validation, three Python tests, TypeScript, Vite production build and desktop/mobile Chrome link/spacing checks passed.
