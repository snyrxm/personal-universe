const { chromium } = require('playwright');
const fs = require('fs');
const assert = require('node:assert/strict');

(async () => {
  const base = process.env.EXPERIENCE_BASE || 'http://127.0.0.1:5186';
  fs.mkdirSync('release/experience-review', { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', req => errors.push(`${req.url()}: ${req.failure()?.errorText}`));
  await page.addInitScript(() => {
    const Native = window.Worker;
    window.workerAudit = { active: 0, created: 0 };
    window.Worker = class extends Native {
      constructor(...args) { super(...args); workerAudit.active++; workerAudit.created++; this.dead = false; }
      terminate() { if (!this.dead) { workerAudit.active--; this.dead = true; } return super.terminate(); }
    };
  });

  await page.goto(base + '/');
  await page.waitForTimeout(700);
  const noLabOnHome = await page.evaluate(() => ![...performance.getEntriesByType('resource')].some(x => /SnowflakeSimulator|growth\.worker/.test(x.name)));
  await page.locator('#featured-project').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'release/experience-review/home-project.png' });
  await page.getByRole('heading', { name: 'Recorded competitive programming activity' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'release/experience-review/home-activity.png' });
  const activityDays = await page.locator('.activity-day').count();

  await page.goto(base + '/laboratory');
  await page.getByRole('heading', { name: 'Snowflake Generator' }).waitFor();
  await page.screenshot({ path: 'release/experience-review/projects.png' });

  await page.route('**/assets/SnowflakeSimulator-*.js', async route => { await new Promise(resolve => setTimeout(resolve, 800)); await route.continue(); });
  await page.goto(base + '/laboratory/snowflake');
  await page.waitForTimeout(150);
  const loadingHeight = await page.locator('.lab-studio-loading').evaluate(el => Math.round(el.getBoundingClientRect().height)).catch(() => null);
  if (loadingHeight) await page.screenshot({ path: 'release/experience-review/studio-loading.png' });
  await page.getByRole('group', { name: 'Simulation mode' }).waitFor();
  await page.screenshot({ path: 'release/experience-review/simulator-generate.png' });
  await page.getByRole('button', { name: 'Draw', exact: true }).click();
  await page.screenshot({ path: 'release/experience-review/simulator-draw.png' });
  await page.getByRole('button', { name: 'Grow crystal', exact: true }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'release/experience-review/simulator-growth.png' });
  const workerOnGrowth = await page.evaluate(() => workerAudit.active);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.waitForTimeout(250);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.locator('#gallery').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'release/experience-review/specimens.png' });
  await page.getByRole('button', { name: /Inspect Classic Snowflake/ }).click();
  await page.screenshot({ path: 'release/experience-review/specimen-inspect.png' });
  await page.getByRole('button', { name: 'Close inspection' }).click();
  await page.goto(base + '/laboratory/snowflake/dossier');
  const workerAfterRoute = await page.evaluate(() => workerAudit.active);
  await page.screenshot({ path: 'release/experience-review/science-dossier.png' });

  await page.goto(base + '/knowledge/database-management-systems/dossier');
  await page.screenshot({ path: 'release/experience-review/topic-dossier.png' });
  const topicTitle = await page.locator('h1').first().textContent();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + '/');
  await page.screenshot({ path: 'release/experience-review/mobile-home.png' });
  const mobileHomeOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  await page.goto(base + '/universe');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'release/experience-review/mobile-graph.png' });
  const mobileGraphOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  await page.goto(base + '/laboratory/snowflake');
  await page.getByRole('group', { name: 'Simulation mode' }).waitFor();
  await page.screenshot({ path: 'release/experience-review/mobile-simulator.png' });
  const mobileSimOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);

  const result = { noLabOnHome, activityDays, loadingHeight, workerOnGrowth, workerAfterRoute, topicTitle, mobileHomeOverflow, mobileGraphOverflow, mobileSimOverflow, errors };
  console.log(JSON.stringify(result, null, 2));
  assert.equal(noLabOnHome, true);
  assert.equal(activityDays, 84);
  assert.equal(workerOnGrowth, 1);
  assert.equal(workerAfterRoute, 0);
  assert.equal(mobileHomeOverflow || mobileGraphOverflow || mobileSimOverflow, false);
  assert.deepEqual(errors, []);
  await browser.close();
})().catch(error => { console.error(error); process.exitCode = 1; });
