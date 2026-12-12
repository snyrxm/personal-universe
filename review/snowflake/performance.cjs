const { chromium } = require("playwright");
const fs = require("node:fs/promises");
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME_PATH ||
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  });
  try {
    const results = [];
    for (const [name, width, height, radius, throttle] of [
      ["desktop-default", 1440, 1000, 160, 1],
      ["desktop-maximum", 1440, 1000, 280, 1],
      ["mobile-emulated", 390, 844, 160, 4],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: 2,
      });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
      await page.goto(
        (process.env.SNOWFLAKE_BASE || "http://127.0.0.1:5175") +
          "/review/snowflake/index.html",
      );
      await page
        .getByRole("button", { name: "Crystal Growth", exact: true })
        .click();
      await page
        .getByLabel("Grid radius (cells)", { exact: true })
        .fill(String(radius));
      await page
        .getByLabel("Grid radius (cells)", { exact: true })
        .press("Tab");
      await page.waitForFunction(() =>
        document
          .querySelector(".sf-readout")
          ?.textContent.includes("0 steps · 1 frozen"),
      );
      await page.evaluate(() => {
        window.perfSamples = [];
        window.gaps = [];
        let last = performance.now();
        window.monitor = setInterval(() => {
          const now = performance.now();
          gaps.push(now - last);
          last = now;
          const t = document.querySelector(".sf-readout")?.textContent;
          const m = t?.match(/([\d.]+) ms render · ([\d.]+) ms worker batch/);
          if (m) perfSamples.push({ render: +m[1], worker: +m[2] });
        }, 25);
      });
      await page.getByRole("button", { name: "Start", exact: true }).click();
      await page.waitForTimeout(2500);
      await page.getByRole("button", { name: "Pause", exact: true }).click();
      const metrics = await page.evaluate(() => {
        clearInterval(monitor);
        const stats = (key) => {
          const a = perfSamples.map((x) => x[key]).sort((a, b) => a - b);
          return {
            median: a[Math.floor(a.length / 2)],
            p95: a[Math.floor(a.length * 0.95)],
          };
        };
        return {
          render: stats("render"),
          worker: stats("worker"),
          maxHeartbeatGapMs: Math.max(...gaps),
          readout: document.querySelector(".sf-readout").textContent,
          samples: perfSamples.length,
        };
      });
      results.push({
        name,
        width,
        height,
        radius,
        cpuThrottle: throttle,
        ...metrics,
      });
      await page.close();
    }
    await fs.writeFile(
      "release/snowflake-review/performance.json",
      JSON.stringify(results, null, 2),
    );
    console.log(JSON.stringify(results, null, 2));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
