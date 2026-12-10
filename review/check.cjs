// Run with NODE_PATH pointing to Playwright, and CHROME_PATH set to a local Chrome binary.
const { chromium } = require('playwright');
const path = require('node:path');

async function review() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    async function capture(name) {
      await page.waitForTimeout(1800);
      await page.screenshot({ path: path.join(__dirname, name + '.png') });
      console.log(name, await page.locator('footer').innerText());
    }
    await page.goto('http://127.0.0.1:5173');
    await page.mouse.move(820, 380);
    await capture('01-field');
    await page.getByRole('button', { name: 'Explore the organism' }).click();
    await capture('02-organism');
    await page.getByRole('button', { name: 'Search topics' }).click();
    await page.getByLabel('Category').selectOption('Computer Science');
    await page.getByLabel('Search topics').fill('Operating Systems');
    await page.locator('.topiclist button').first().click();
    await capture('03-operating-systems');
    for (const [topic, file] of [['CPU Scheduling','04-scheduler'],['Round Robin','05-round-robin']]) {
      await page.locator('.nodeLabel').filter({ hasText: topic }).first().click();
      await capture(file);
    }
    await page.getByRole('button', { name: /Up one level/ }).click();
    await page.waitForURL('**/knowledge/cpu-scheduling');
    await page.goBack();
    await page.waitForURL('**/knowledge/round-robin');
    await page.getByTitle('Return to full organism').click();
    await page.waitForURL('**/universe');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Field', exact: true }).click();
    await capture('06-mobile');
    if (errors.length) throw new Error(errors.join('\n'));
  } finally { await browser.close(); }
}
review().catch(error => { console.error(error); process.exitCode = 1; });
