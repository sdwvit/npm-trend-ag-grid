const { chromium } = require('playwright');

const URL = 'https://npmtrends.com/ag-charts-community-vs-ag-grid-community-vs-ag-grid-enterprise';

const RANGE_LABELS = ['1m', '3m', '6m', '1y', '2y', '5y'];
const SWITCH_EVERY_MS = 10_000;
const REFRESH_EVERY_MS = 24 * 60 * 60 * 1000;

async function clickRange(page, label) {
  const btn = page.getByRole('button', { name: new RegExp(`^${label}$`, 'i') });
  if (await btn.count()) {
    await btn.first().click();
    return true;
  }

  const link = page.getByRole('link', { name: new RegExp(`^${label}$`, 'i') });
  if (await link.count()) {
    await link.first().click();
    return true;
  }

  const text = page.locator(`text=/^${label}$/i`);
  if (await text.count()) {
    await text.first().click();
    return true;
  }

  return false;
}

async function run() {
  const browser = await chromium.launch({
    headless: false,
    args: process.env.KIOSK === '1' ? ['--kiosk'] : [],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
  });

  const page = await context.newPage();
  await page.goto(URL, { waitUntil: 'networkidle' });

  let index = 0;
  let lastRefresh = Date.now();

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const label = RANGE_LABELS[index % RANGE_LABELS.length];
    const clicked = await clickRange(page, label);
    if (!clicked) {
      console.warn(`Could not find range control for "${label}".`);
    }

    index += 1;

    if (Date.now() - lastRefresh >= REFRESH_EVERY_MS) {
      await page.reload({ waitUntil: 'networkidle' });
      lastRefresh = Date.now();
    }

    await page.waitForTimeout(SWITCH_EVERY_MS);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
