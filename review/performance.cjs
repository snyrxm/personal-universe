const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const base = process.env.REVIEW_BASE || "http://127.0.0.1:5186";
    const started = performance.now();
    await page.goto(base + "/universe");
    await page.locator(".atlas-label-layer").waitFor();
    const loadedMs = Math.round(performance.now() - started);
    const frame = await page.evaluate(() => new Promise((resolve) => {
      const samples = []; let last = performance.now();
      const tick = (now) => { samples.push(now - last); last = now; if (samples.length < 120) requestAnimationFrame(tick); else { samples.shift(); samples.sort((a,b) => a-b); resolve({ median: samples[Math.floor(samples.length/2)], p95: samples[Math.floor(samples.length*.95)], max: samples.at(-1), heap: performance.memory?.usedJSHeapSize ?? null }); } };
      requestAnimationFrame(tick);
    }));
    const selectedAt = performance.now();
    await page.getByLabel("Jump to discipline or topic").selectOption("computer-science");
    await page.waitForURL("**/knowledge/computer-science");
    const selectionMs = Math.round(performance.now() - selectedAt);
    const viewports = [];
    for (const [width,height] of [[1920,1080],[1440,900],[1280,800],[1024,768],[780,840],[390,844]]) {
      await page.setViewportSize({width,height});
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      viewports.push({width,height,overflow});
      assert.equal(overflow, false);
    }
    console.log(JSON.stringify({loadedMs,frame,selectionMs,viewports}));
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
