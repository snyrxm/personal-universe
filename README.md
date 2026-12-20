# Manas • Apartment portfolio

The root route opens the physical computer. Activate it to approach the desktop. Projects opens a window with Snowflake specimens. The Music command opens the playlist. Touch Grass or the area around the monitor leads through the window. Back to desktop restores the previous window.

## Routes and assets

- `/` renders the apartment. `/projects` and `/laboratory` start at the desktop with Projects open.
- `/laboratory/snowflake` loads the existing simulator. The optional `specimen` query selects an ID from the project registry. The drawing opens Draw mode. Six reproducible configurations use the simulator’s specimen loader.
- `/laboratory/snowflake/dossier` keeps the technical article. Both deep links also support the `/projects` prefix.
- [Scene sources and interaction notes](docs/apartment.md) and [Snowflake engine](docs/phase4/snowflake-engine.md) document this branch. Atlas-era design notes, roadmap and content guides describe v0.4.1 and earlier. Git preserves those releases.

## Run and check

Use Node 22+, the pnpm version in package.json and Python 3.11+. Cloudflare Pages uses the existing Vite build and dist output. No secrets or database are required.

```sh
pnpm install --frozen-lockfile
pnpm run validate
python3 scripts/test_records.py
node node_modules/typescript/bin/tsc --noEmit
node scripts/test-snowflake.mjs
pnpm run build
pnpm run dev --port 5186
```

With Playwright available to Node and Chromium installed, run `node review/apartment.cjs` in another terminal. Set CHROME to override the browser executable and REVIEW_BASE to test the deployed branch. The existing macOS Chrome export test is `node review/snowflake/integrated.cjs`.
