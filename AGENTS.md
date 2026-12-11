# AGENTS.md — Shared Instructions for OpenAI Codex & Google Antigravity

## Project Overview

Personal Digital Universe (`personal-universe`), an interactive personal knowledge atlas inspired by Mindcorpus. Built as a static-first React 19 + TypeScript + Vite + Three.js application with:

- Animated ASCII / procedural WebGL neural organism homepage (`/`) with local image-to-ASCII conversion and export.
- Interactive 3D knowledge atlas (`/universe` and `/knowledge/:id`) with recursive node expansion, animated SVG minimap (`LivingMap`), search index, and quality/density presets.
- **5 domains** (`Mathematics and Statistics`, `Competitive Programming`, `Computer Science`, `Programming and Tools`, `Projects and Experimentation`) and **260 canonical knowledge records** in `content/topics.json`.
- Knowledge dossiers (`/knowledge/:id/dossier`), reading resources (`content/resources.json`), personal records (`content/personal.json`), Codeforces snapshot analytics (`content/codeforces.json`), and manual LeetCode import fallback (`content/leetcode.json`).

## Directory Structure

```text
content/       Public JSON datasets (topics, relations, resources, personal, codeforces, leetcode)
scripts/       Python 3.11+ content validation, provider sync, and unit tests
src/
  app/         (reserved in architecture)
  core/        data.ts, activity.ts — graph queries, search data, signal/activity calculation
  engines/     Ascii.tsx, Organism.tsx, anatomy.ts, LivingMap.tsx, Graph.tsx
  features/    Dossier.tsx, Activity.tsx
  main.tsx     SPA shell, routing, settings, keyboard/UI overlays
  style.css    Design tokens and responsive layout rules
review/        Local Playwright verification scripts (screenshots excluded by .gitignore)
```

## Authoritative Docs

Read these before making changes:

- `HANDOFF.md` — Current state, last verified checks, known issues, and immediate next step.
- `ARCHITECTURE.md` — System boundaries, hosting architecture, and deployment/sync notes.
- `DESIGN_SYSTEM.md` — Color tokens, typography, layout rules, and graph visual guidelines.
- `CONTENT_GUIDE.md` — JSON schemas, personal record rules, and Codeforces/LeetCode sync procedures.
- `ROADMAP.md` — Phased scope and release gates.

## Development, Validation & Build Commands

Requires **Node.js 22+**, **pnpm 11.25.0** (`packageManager` in `package.json`), and **Python 3.11+**.

```sh
pnpm install --frozen-lockfile   # Install reproducible dependencies
pnpm run dev                     # Local dev server on http://127.0.0.1:5173/
pnpm run validate                # python3 scripts/content.py
python3 scripts/test_records.py  # Run snapshot, deduplication, and schema unit tests
node node_modules/typescript/bin/tsc --noEmit
pnpm run build                   # Runs content validation, tsc --noEmit, and vite build -> dist/
```

If an agent environment lacks `node` on `PATH` or uses a sandboxed Node binary that rejects Rollup's native addon signature, prepend a Node 22+ `bin/` directory to `PATH` or invoke `node node_modules/vite/bin/vite.js` directly.

## Design Preservation & Content Integrity Rules

- **Preserve Phase 3.1/3.2 architecture:** Do not rewrite `Organism.tsx`, `anatomy.ts`, or `Ascii.tsx`, and do not reintroduce rectangular label backgrounds or finance/trading topics or domains.
- **No fabricated claims:** Never invent learning progress, completions, dates, contest metrics, or unverified citations. Keep LeetCode read-only/manual import unless a verified public snapshot is imported via `scripts/content.py --import-leetcode`.
- **Public-only bundle boundary:** Never commit `.env*`, API tokens, private emails, private personal records, or local home-directory machine paths into `content/`, `src/`, or tracked docs. Everything in `content/` ships in the client bundle.
- **Bundle note:** Production JS bundle (`dist/assets/index-*.js`) is ~822 kB; leave code-splitting for the dedicated optimization phase unless a deployment constraint requires otherwise.

## Git & Branch Workflow

- `main` — Stable production releases only; auto-deploys to Cloudflare Pages upon merge/push after explicit user approval.
- `dev` — Active integration branch; deploys to Cloudflare Pages preview environment.
- `feature/<topic>` — New features branched from `dev`.
- `fix/<issue>` — Targeted bug fixes branched from `dev` (or `main` for hotfixes).

### Collaboration & Handoff Protocol

1. Read `HANDOFF.md` and run `git status` before editing any file.
2. Preserve existing uncommitted work and avoid touching unrelated modules.
3. Do not run two agents simultaneously in the same working tree; use `git worktree` on separate `feature/*` or `fix/*` branches if parallel work is needed:
   ```sh
   git fetch origin dev
   git worktree add ../personal-universe-<topic> -b feature/<topic> origin/dev
   # After merging to dev, clean up:
   git worktree remove ../personal-universe-<topic>
   ```
4. Never merge unfinished features into `main`, and never trigger or alter production hosting/domains without explicit user approval.
5. Before concluding work, run `pnpm run validate`, `python3 scripts/test_records.py`, `tsc --noEmit`, `pnpm run build`, and inspect affected routes in a browser (or Cloudflare Pages preview deployment); then update `HANDOFF.md` with exact commands, outcomes, modified files, known issues, and next steps.
