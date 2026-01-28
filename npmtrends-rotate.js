if (
  !process.env.PLAYWRIGHT_HOST_PLATFORM_OVERRIDE &&
  process.platform === "darwin" &&
  process.arch === "arm64"
) {
  process.env.PLAYWRIGHT_HOST_PLATFORM_OVERRIDE = "mac-arm64";
}

const { chromium } = require("playwright");

const URL = "https://npmtrends.com/ag-grid-enterprise";

const SWITCH_EVERY_MS = 10_000;
const REFRESH_EVERY_MS = 24 * 60 * 60 * 1000;
const HEADLESS = process.env.HEADLESS === "1";
const VERIFY_ONCE = process.env.VERIFY_ONCE === "1";

async function clickRange(page, label) {
  const select = page.locator("select.chart-heading-select");
  await select.waitFor({ state: "visible", timeout: 10_000 });
  await select.selectOption({ label });
  return true;
}

async function getRangeLabels(page) {
  const select = page.locator("select.chart-heading-select");
  await select.waitFor({ state: "visible", timeout: 10_000 });
  const labels = await select.locator("option").evaluateAll((options) =>
    options
      .map((option) => (option.textContent || "").trim())
      .filter((label) => label.length > 0),
  );
  return [...new Set(labels)];
}

async function addPackage(page, name) {
  const input = page.locator("input#search_form_input");
  await input.waitFor({ state: "visible", timeout: 10_000 });
  await input.click();
  await page.waitForTimeout(250);
  await page.keyboard.type(name, { delay: 60 });
  await page.waitForTimeout(300);
  const exactOption = page.getByRole("option", {
    name: new RegExp(`^${name}$`, "i"),
  });
  try {
    await exactOption.first().waitFor({ state: "visible", timeout: 5_000 });
    await exactOption.first().click();
  } catch {
    const exactText = page.locator(`text=/^${name}$/i`);
    await exactText.first().waitFor({ state: "visible", timeout: 5_000 });
    await exactText.first().click();
  }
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

  let rangeLabels = await getRangeLabels(page);
  let index = 0;
  let lastRefresh = Date.now();

  // eslint-disable-next-line no-constant-condition
  while (true) {
    if (!rangeLabels.length) {
      console.warn("No range labels found for chart controls.");
    } else {
      const label = rangeLabels[index % rangeLabels.length];
      const clicked = await clickRange(page, label);
      if (!clicked) {
        console.warn(`Could not find range control for "${label}".`);
      }
    }

    index += 1;

    if (Date.now() - lastRefresh >= REFRESH_EVERY_MS) {
      await page.reload({ waitUntil: "networkidle" });
      rangeLabels = await getRangeLabels(page);
      lastRefresh = Date.now();
    }

    await page.waitForTimeout(SWITCH_EVERY_MS);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
