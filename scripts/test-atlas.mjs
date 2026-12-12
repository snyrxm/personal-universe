import { createRequire } from "node:module";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const require = createRequire(import.meta.url);
const { build } = createRequire(require.resolve("vite"))("esbuild");
const dir = await mkdtemp(join(tmpdir(), "atlas-tests-"));
try {
  const output = join(dir, "atlas.mjs");
  await build({ entryPoints: ["review/atlas/atlas.test.ts"], bundle: true, platform: "node", format: "esm", outfile: output });
  const result = spawnSync(process.execPath, [output], { stdio: "inherit" });
  process.exitCode = result.status ?? 1;
} finally {
  await rm(dir, { recursive: true, force: true });
}
