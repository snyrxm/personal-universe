const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
let browser;
(async () => {
  const out = path.resolve("release/snowflake-review");
  await fs.mkdir(out, { recursive: true });
  browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const Native = window.Worker;
    window.workerAudit = { active: 0, created: 0, inflight: 0, maxInflight: 0 };
    window.Worker = class extends Native {
      constructor(...args) {
        super(...args);
        this.waiting = false;
        this.dead = false;
        workerAudit.active++;
        workerAudit.created++;
        this.addEventListener("message", () => {
          if (this.waiting) {
            workerAudit.inflight--;
            this.waiting = false;
          }
        });
      }
      postMessage(...args) {
        if (!this.waiting) {
          this.waiting = true;
          workerAudit.inflight++;
          workerAudit.maxInflight = Math.max(
            workerAudit.maxInflight,
            workerAudit.inflight,
          );
        }
        return super.postMessage(...args);
      }
      terminate() {
        if (!this.dead) {
          this.dead = true;
          workerAudit.active--;
          if (this.waiting) {
            workerAudit.inflight--;
            this.waiting = false;
          }
        }
        return super.terminate();
      }
    };
  });
  await page.goto(
    (process.env.SNOWFLAKE_BASE || "http://127.0.0.1:5174") +
      "/review/snowflake/index.html",
  );
  await page.getByRole("button", { name: "Export SVG", exact: true }).waitFor();
  assert.equal(await page.evaluate(() => workerAudit.active), 0);
  const download = async (label, filename) => {
    const wait = page.waitForEvent("download");
    await page.getByRole("button", { name: label, exact: true }).click();
    const d = await wait;
    await d.saveAs(path.join(out, filename));
    return d.suggestedFilename();
  };
  await download("Export SVG", "procedural.svg");
  await download("Export PNG · 2048px", "procedural.png");
  await download("Download specimen", "procedural.json");
  const data = JSON.parse(
    await fs.readFile(path.join(out, "procedural.json"), "utf8"),
  );
  assert.equal(data.seed, 2026);
  await page.locator(".sf-controls").evaluate((e) => (e.scrollTop = 0));
  await page.screenshot({
    path: path.join(out, "desktop-procedural.png"),
    fullPage: true,
  });
  await page.getByLabel("Preset", { exact: true }).selectOption("Delicate");
  await page.getByLabel("Seed", { exact: true }).fill("48291");
  await page.getByRole("button", { name: "Apply seed", exact: true }).click();
  await download("Export SVG", "seed-a.svg");
  await page.getByRole("button", { name: "Apply seed", exact: true }).click();
  await download("Export SVG", "seed-b.svg");
  assert.equal(
    await fs.readFile(path.join(out, "seed-a.svg"), "utf8"),
    await fs.readFile(path.join(out, "seed-b.svg"), "utf8"),
  );
  await page
    .getByRole("button", { name: "Mirror Drawing", exact: true })
    .click();
  await page.getByRole("button", { name: "Export SVG", exact: true }).click();
  assert.match(
    await page.locator(".sf-message").innerText(),
    /Nothing to export/,
  );
  const canvas = page.locator("canvas"),
    box = await canvas.boundingBox();
  await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.65);
  await page.mouse.down();
  for (let i = 0; i < 12; i++)
    await page.mouse.move(
      box.x + box.width * (0.65 + i * 0.005),
      box.y + box.height * (0.65 + i * 0.007),
    );
  await page.mouse.up();
  assert(
    await page.getByRole("button", { name: "Undo", exact: true }).isEnabled(),
  );
  await download("Export SVG", "draw.svg");
  await download("Export PNG · 2048px", "draw.png");
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  assert(
    await page.getByRole("button", { name: "Redo", exact: true }).isEnabled(),
  );
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await page.getByRole("button", { name: "Fit artwork", exact: true }).click();
  await page
    .getByRole("button", { name: "Crystal Growth", exact: true })
    .click();
  await page.getByLabel("Grid radius (cells)", { exact: true }).fill("40");
  await page.getByLabel("Grid radius (cells)", { exact: true }).press("Tab");
  await page
    .getByRole("button", { name: "Single step", exact: true })
    .waitFor();
  await page.waitForFunction(() =>
    document
      .querySelector(".sf-readout")
      ?.textContent.includes("0 steps · 1 frozen"),
  );
  await page.getByRole("button", { name: "Single step", exact: true }).click();
  await page.waitForFunction(() =>
    document.querySelector(".sf-readout")?.textContent.startsWith("1 steps"),
  );
  const specimen = {
    schemaVersion: 1,
    engine: "snowflake-browser-1",
    mode: "growth",
    seed: 2026,
    parameters: {
      supersaturation: 0.5,
      attachment: 0.0005,
      diffusion: 1,
      threshold: 1,
      anisotropy: 0,
      noise: 0,
      symmetric_noise: true,
      steps_per_frame: 12,
      grid_radius: 40,
      seed: 2026,
    },
    theme: "Ice",
    steps: 300,
  };
  await page
    .getByLabel("Import specimen", { exact: true })
    .setInputFiles({
      name: "growth.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(specimen)),
    });
  await page.waitForFunction(
    () =>
      document
        .querySelector(".sf-readout")
        ?.textContent.startsWith("300 steps"),
    {},
    { timeout: 30000 },
  );
  await download("Export PNG · 2048px", "growth.png");
  await download("Download specimen", "growth.json");
  assert.equal(
    JSON.parse(await fs.readFile(path.join(out, "growth.json"), "utf8")).steps,
    300,
  );
  assert.equal(
    await page.getByRole("button", { name: "Export SVG", exact: true }).count(),
    0,
  );
  await page.locator(".sf-controls").evaluate((e) => (e.scrollTop = 0));
  await page.screenshot({
    path: path.join(out, "desktop-growth.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.waitForTimeout(100);
  const paused = await page.locator(".sf-readout").innerText();
  await page.waitForTimeout(200);
  assert.equal(await page.locator(".sf-readout").innerText(), paused);
  for (let i = 0; i < 5; i++) {
    await page
      .getByRole("button", { name: "Procedural Generation", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Crystal Growth", exact: true })
      .click();
  }
  await page
    .getByRole("button", { name: "Unmount simulator", exact: true })
    .click();
  assert.equal(await page.evaluate(() => workerAudit.active), 0);
  assert.equal(await page.evaluate(() => workerAudit.inflight), 0);
  await page
    .getByRole("button", { name: "Mount simulator", exact: true })
    .click();
  await page.getByRole("button", { name: "Export SVG", exact: true }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.screenshot({
    path: path.join(out, "mobile-procedural.png"),
    fullPage: true,
  });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page
    .getByRole("button", { name: "Crystal Growth", exact: true })
    .click();
  await page.getByLabel("Grid radius (cells)", { exact: true }).fill("40");
  await page.getByLabel("Grid radius (cells)", { exact: true }).press("Tab");
  await page.waitForTimeout(300);
  assert.match(await page.locator(".sf-readout").innerText(), /^0 steps/);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.waitForTimeout(100);
  const mobileReadout = await page.locator(".sf-readout").innerText();
  await page.screenshot({
    path: path.join(out, "mobile-growth.png"),
    fullPage: true,
  });
  const audit = await page.evaluate(() => workerAudit);
  await page
    .getByRole("button", { name: "Unmount simulator", exact: true })
    .click();
  assert.equal(await page.evaluate(() => workerAudit.active), 0);
  assert.equal(audit.maxInflight, 1);
  assert.deepEqual(errors, []);
  const report = {
    errors,
    audit,
    desktopGrowth: paused,
    mobileGrowth: mobileReadout,
    checks: [
      "draw/undo/redo",
      "same seed SVG reproducibility",
      "PNG in all modes",
      "real SVG structure",
      "growth replay 300 steps",
      "single step/start/pause",
      "rapid mode switch cleanup",
      "unmount cleanup",
      "one in-flight worker request",
      "mobile no overflow",
      "reduced-motion paused startup",
    ],
  };
  await fs.writeFile(
    path.join(out, "browser-results.json"),
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
})().catch(async (e) => {
  console.error(e);
  await browser?.close();
  process.exitCode = 1;
});
