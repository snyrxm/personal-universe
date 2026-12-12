const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  fs.mkdirSync('release/experience-review', { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const [name, url] of [
    ['before-home', 'https://feature-visual-redesign.snyrxm.pages.dev/'],
    ['before-graph', 'https://feature-visual-redesign.snyrxm.pages.dev/universe'],
    ['production-home', 'https://snyrxm.pages.dev/'],
    ['mindcorpus-home', 'https://mindcorpus.org/'],
  ]) {
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `release/experience-review/${name}.png` });
    console.log(name, response?.status(), await page.title());
  }
  await browser.close();
})().catch(error => { console.error(error); process.exitCode = 1; });
