const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");

(async () => {
  const out = path.resolve("release/experience-review/exports");
  await fs.mkdir(out, { recursive: true });
  const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
  try {
    const page = await browser.newPage({ acceptDownloads: true });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto((process.env.REVIEW_BASE || "http://127.0.0.1:5186") + "/laboratory/snowflake");
    await page.getByRole("button", { name: "Export SVG", exact: true }).waitFor();
    async function save(name, filename) {
      const pending = page.waitForEvent("download");
      await page.getByRole("button", { name, exact: true }).click();
      await (await pending).saveAs(path.join(out, filename));
    }
    await save("Export SVG", "generate.svg");
    await save("Export PNG · 2048px", "generate.png");
    await save("Save config .json", "generate.json");
    const config = JSON.parse(await fs.readFile(path.join(out, "generate.json"), "utf8"));
    assert.equal(config.seed, 2026);
    await page.getByRole("button", { name: "Draw", exact: true }).click();
    await page.locator(".sf-stage canvas").first().waitFor();
    const canvas = page.locator(".sf-stage canvas").first();
    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + box.width * .62, box.y + box.height * .62);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .72, box.y + box.height * .68, { steps: 12 });
    await page.mouse.up();
    await save("Export SVG", "draw.svg");
    await page.getByRole("button", { name: "Grow crystal", exact: true }).click();
    await page.getByRole("button", { name: "Step", exact: true }).click();
    await save("Export PNG · 2048px", "growth.png");
    await save("Save config .json", "growth.json");
    assert.equal(errors.length, 0, errors.join("\n"));
    console.log(JSON.stringify({ exports: ["generate.svg", "generate.png", "generate.json", "draw.svg", "growth.png", "growth.json"], errors }));
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
