if (
  !process.env.PLAYWRIGHT_HOST_PLATFORM_OVERRIDE &&
  process.platform === "darwin" &&
  process.arch === "arm64"
) {
  process.env.PLAYWRIGHT_HOST_PLATFORM_OVERRIDE = "mac-arm64";
}

const { chromium } = require("playwright");

const URL = "https://npmtrends.com/ag-grid-enterprise";

const RANGE_LABELS = ["1m", "3m", "6m", "1y", "2y", "5y"];
const SWITCH_EVERY_MS = 10_000;
const REFRESH_EVERY_MS = 24 * 60 * 60 * 1000;
const HEADLESS = process.env.HEADLESS === "1";
const VERIFY_ONCE = process.env.VERIFY_ONCE === "1";

async function clickRange(page, label) {
  const btn = page.getByRole("button", { name: new RegExp(`^${label}$`, "i") });
  if (await btn.count()) {
    await btn.first().click();
    return true;
  }

  const link = page.getByRole("link", { name: new RegExp(`^${label}$`, "i") });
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

async function addPackage(page, name) {
  const input = page.locator("input#search_form_input");
  await input.waitFor({ state: "visible", timeout: 10_000 });
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const box = await input.boundingBox();
    if (box) {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, {
        force: true,
      });
    } else {
      await input.click({ force: true });
    }
    await input.evaluate((el) => el.focus());
    const focused = await page.evaluate(
      () =>
        document.activeElement &&
        document.activeElement.id === "search_form_input",
    );
    if (focused) {
      break;
    }

    await page.waitForTimeout(250);
  }

  await page.keyboard.press(
    process.platform === "darwin" ? "Meta+A" : "Control+A",
  );
  await page.keyboard.type(name, { delay: 60 });
  await page.waitForTimeout(500);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page
    .waitForURL(
      /ag-grid-(enterprise|community).*ag-grid-(enterprise|community)/i,
      {
        timeout: 20_000,
      },
    )
    .catch(() => {});
}

async function run() {
  const browser = await chromium.launch({
    headless: HEADLESS,
    args: process.env.KIOSK === "1" ? ["--kiosk"] : [],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:122.0) Gecko/20100101 Firefox/122.0",
  });

  const page = await context.newPage();
  await page.goto(URL);
  await addPackage(page, "ag-grid-community");
  if (VERIFY_ONCE) {
    await page.waitForTimeout(2_000);
    await browser.close();
    return;
  }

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
      await page.reload({ waitUntil: "networkidle" });
      lastRefresh = Date.now();
    }

    await page.waitForTimeout(SWITCH_EVERY_MS);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
