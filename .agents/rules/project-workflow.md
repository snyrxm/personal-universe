# Workspace Agent Rule

Follow [AGENTS.md](../../AGENTS.md) as the single shared specification for both OpenAI Codex and Google Antigravity in this repository.

Before starting any task:
1. Read `HANDOFF.md` and inspect `git status`.
2. Preserve uncommitted changes and unrelated components.
3. Never deploy to production (`main`) or modify hosting without explicit user approval.
4. Validate (`pnpm run build` + `python3 scripts/test_records.py`) and update `HANDOFF.md` before finishing.
