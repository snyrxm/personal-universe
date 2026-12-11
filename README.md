# Personal Digital Universe — visual prototype

Run with Node 22+, pnpm 11 (`packageManager` pinned in `package.json`), and Python 3.11+:

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

For local verification without `pnpm` on `PATH` (for example in restricted agent runtimes), invoke the installed binaries directly with a Node 22+ executable:

```sh
node node_modules/vite/bin/vite.js --host 127.0.0.1
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vite/bin/vite.js build
```

The local development server runs at http://127.0.0.1:5173/.

## Hosting, release workflow & sync

- **GitHub repository:** `https://github.com/snyrxm/personal-universe` (private; `main` production, `dev` integration, `feature/*`, `fix/*`)
- **Hosting provider:** Cloudflare Pages (Free plan — unlimited static bandwidth/requests, HTTPS, native GitHub integration, automatic SPA fallback to `index.html`, automatic preview URLs for `dev` and PR branches)
- **Production URL:** `https://snyrxm.pages.dev/` (deployed from `main` at commit `5e99986`, release tag `v0.3.2`)
- **Preview URLs:** `https://dev.snyrxm.pages.dev/` (`dev` branch) and per-branch/PR Cloudflare Pages aliases (`<branch-slug>.snyrxm.pages.dev` / `<hash>.snyrxm.pages.dev`); previews are publicly accessible over HTTPS unless restricted with Cloudflare Access and never overwrite production.
- **Build configuration:** Build command `pnpm run build` (runs `python3 scripts/content.py && tsc --noEmit && vite build`), output directory `dist`
- **Data synchronization:** Currently static at build time (`python3 scripts/sync.py` writes `content/codeforces.json` before committing/building). Future automation will run `scripts/sync.py` on a schedule via GitHub Actions or a Cloudflare Worker trigger, commit verified changes to `dev`/`main`, and trigger a fresh Cloudflare Pages build.

### Release & rollback steps

1. Branch from `dev` (`feature/<name>` or `fix/<name>`), implement changes, and run `pnpm run validate`, `python3 scripts/test_records.py`, `tsc --noEmit`, and `pnpm run build`.
2. Commit and push to `dev` (or PR into `dev`) to inspect the Cloudflare Pages preview deployment.
3. After explicit approval, merge `dev` into `main` (`git checkout main && git merge --ff-only dev && git push origin main`) and tag releases (`git tag -a vX.Y.Z -m "..." && git push origin vX.Y.Z`).
4. **Check status/logs:** Inspect the Cloudflare Dashboard (**Workers & Pages → `<project>` → Deployments**) or GitHub commit checks.
5. **Rollback / recover:** Either select **Rollback to this deployment** on a prior stable production deployment in the Cloudflare Dashboard, or revert/reset `main` via a revert commit (`git revert <bad-commit> && git push origin main`) to trigger a clean rebuild. If a build fails, fix on `dev`/`fix/*`, verify `pnpm install --frozen-lockfile && pnpm run build` locally, then merge to `main`.

## Review the revised organism

Open the field and move the pointer through the mantle. Choose **Explore the organism**, open **Search topics**, and select **Operating Systems**. Click **CPU Scheduling** and then **Round Robin** directly in the scene. Each selection has its own address. The breadcrumb, **Up one level**, and the global map provide return paths. Drag to orbit, use the wheel to zoom, and right-drag to pan.

The field, atlas and subject expansions use a persistent Three.js point buffer. A seeded sampler builds a corrugated mantle, inner ribs, bundled domain filaments and fine branches. The homepage shader draws these samples through a monospace glyph atlas. On entry, glyphs become points and move onto domain branches. A selection gathers samples toward its anchor and reorganizes them into topic clusters and connecting filaments over 1.2 seconds. A new selection can interrupt that motion. Camera poses are stored for visited views within the mounted session.

Topic hierarchy, descriptions and relationships live in `src/core/data.ts`. The topic catalog now includes five domains and 260 canonical knowledge records. Sample points are visual geometry. Search and direct URLs resolve semantic records. The minimap projects the underlying mantle and branches and highlights the active region.

Settings include low, medium, high and automatic quality. The renderer adjusts pixel ratio and sample count. Reduced motion skips spatial travel and animated deformation. Hide interface removes surrounding controls. For uploaded images the Canvas 2D converter samples luminance and edges, compensates for glyph aspect ratio and supports text and PNG export. Image data stays in browser memory.

## Browser review

The review directory contains desktop captures of the field, global atlas and three nested subject views, plus a narrow viewport capture. The browser path exercised search, category filtering, direct scene labels, breadcrumb hierarchy, the minimap return action and browser history. Separate checks exercised local image loading, text and PNG downloads, the direct Operating Systems URL and reduced motion. Run `review/check.cjs` against the local server with Playwright on Node's module path and CHROME_PATH set to the local Chrome executable to refresh the captures.

The footer reports smoothed frame intervals in the active browser. This is display cadence including rendering and scheduling. It does not isolate GPU execution time. The narrow viewport capture uses desktop Chrome emulation. Physical phone GPU performance remains unmeasured. The WebGL organism requires a compatible context. The searchable topic index and canonical addresses remain available without it.

The curriculum includes recursive paths for operating systems, networking, dynamic programming, graph algorithms and the other subject areas. Future features remain tracked in ROADMAP.md.


## Learning and practice

Open /knowledge/data-structures-and-algorithms and select Read dossier. The programming overview is at /knowledge/competitive-programming/dossier. Readings and recommended exercises are distinct from your recorded progress. The Codeforces snapshot contains real public submissions and rated contest history. The public LeetCode request returned HTTP 403. Its panel will display sourced totals after a successful refresh or manual import.

Use Python 3.11+ for validation and refresh. See [CONTENT_GUIDE.md](CONTENT_GUIDE.md). Run `python3 scripts/test_records.py` for the deduplication, failed-refresh retention, schema and aggregate-only tests. Browser checks and captures are in review/phase3.cjs and review/phase3-*.png. Production hosting on Cloudflare Pages (`https://snyrxm.pages.dev/`) and direct SPA fallback routes are verified; automated scheduled synchronization remains pending.
