// Checks the Session tab of the rip stage in a running app:
//   APP_URL=http://127.0.0.1:3100 node tests/session-tab.e2e.mjs
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const url = process.env.APP_URL || "http://127.0.0.1:3100";
const screenshot =
  process.env.SCREENSHOT ||
  "/workspace/riponomics-review/live/session-tab-live.png";
const maxStorage = 50_000;
const boxes = [
  "2025-panini-national-treasures-football-hobby",
  "2026-topps-series-2-baseball-hobby",
];

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
});
const page = await browser.newPage({
  viewport: { width: 1280, height: 900 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(12000);
const errors = [];
page.on("pageerror", (e) => {
  errors.push(String(e));
  console.error(e);
});
page.on("console", (message) => {
  if (message.type() !== "error") return;
  errors.push(message.text());
  console.error(message.text(), message.location().url);
});
// Fixed seeds, so a failure can be repeated. A reload starts them again.
await page.addInitScript(() => {
  const real = crypto.getRandomValues.bind(crypto);
  let seed = 4200;
  crypto.getRandomValues = (array) => {
    if (!(array instanceof Uint32Array) || array.length !== 1) return real(array);
    array[0] = seed++;
    return array;
  };
});

const btn = (name) => page.getByRole("button", { name, exact: true });
const tab = (name) => page.getByRole("tab", { name, exact: true });
const tiles = page.locator(".pullGrid .pullTile");
const details = page.getByRole("dialog", { name: "Card details" });

async function openTab(name) {
  await tab(name).click();
  await page
    .getByRole("tab", { name, exact: true, selected: true })
    .waitFor();
}
/** "$1,234.50" in cents, and -1 for a card without a price. */
function parsePrice(text) {
  if (text.trim() === "Unpriced") return -1;
  assert.match(text.trim(), /^\$[\d,]+\.\d\d$/, "Unexpected price: " + text);
  return Math.round(Number(text.replace(/[$,\s]/g, "")) * 100);
}
/** Number in a filter button such as "All (30)". */
async function filterCount(name) {
  const text = await page
    .locator(".pullFilters button")
    .filter({ hasText: name })
    .innerText();
  return Number(/\(([\d,]+)\)/.exec(text)[1].replace(/,/g, ""));
}
/** Prices on every page of the current list. Ends on its first page. */
async function readAllPrices() {
  const next = btn("Next page");
  const previous = btn("Previous page");
  const prices = [];
  for (;;) {
    const visible = await tiles.locator(".pullPrice").allInnerTexts();
    assert.equal(visible.length, await tiles.count(), "Every tile has a price");
    prices.push(...visible.map(parsePrice));
    if (!(await next.count()) || (await next.isDisabled())) break;
    assert.equal(visible.length, 20, "Full pages hold 20 cards");
    const range = await page.locator(".pullRange").innerText();
    await next.click();
    await page.waitForFunction(
      (old) => document.querySelector(".pullRange").innerText !== old,
      range,
    );
  }
  while ((await previous.count()) && (await previous.isEnabled()))
    await previous.click();
  return prices;
}
function assertDescending(prices, label) {
  for (let i = 1; i < prices.length; i++)
    assert(
      prices[i - 1] >= prices[i],
      `${label}: card ${i} (${prices[i - 1]}) is before card ${i + 1} (${prices[i]})`,
    );
}
/** Rips a box and returns all its prices from This rip. */
async function ripBox(previousRips) {
  await btn("Rip box").click();
  await page
    .getByRole("tab", { name: "This rip", exact: true, selected: true })
    .waitFor();
  await page
    .locator(".openingMetaLine")
    .filter({ hasText: `Seed ${4200 + previousRips}` })
    .waitFor();
  const prices = await readAllPrices();
  assert.equal(prices.length, await filterCount(/^All \(/));
  return prices;
}
const sorted = (rips) => rips.flat().sort((a, b) => b - a);

/** Opens Session and compares the whole list with the cards of each rip. */
async function assertSession(rips, label) {
  await openTab("Session");
  const expected = sorted(rips);
  assert.equal(await filterCount(/^All \(/), expected.length, label + ": All count");
  const prices = await readAllPrices();
  assert.equal(prices.length, expected.length, label + ": cards listed");
  assertDescending(prices, label);
  assert.deepEqual(prices, expected, label + ": prices");
  const pulled = await page.locator(".stageNumbers strong").nth(1).innerText();
  assert.equal(
    prices.reduce((sum, cents) => sum + Math.max(0, cents), 0),
    parsePrice(pulled),
    label + ": cards add up to Pulled",
  );
  assert.match(
    await page.locator(".pullToolbar").innerText(),
    /Highest value first/i,
  );
}
async function assertFilters(label) {
  const total = await filterCount(/^All \(/);
  for (const name of [/^Hits & Parallels/, /^\$[\d,]+\+/]) {
    const count = await filterCount(name);
    assert(count <= total, `${label}: ${name} count`);
    await page.locator(".pullFilters button").filter({ hasText: name }).click();
    const prices = await readAllPrices();
    assert.equal(prices.length, count, `${label}: ${name} cards`);
    assertDescending(prices, `${label}: ${name}`);
  }
  await page.locator(".pullFilters button").filter({ hasText: /^All \(/ }).click();
}
async function assertDetails(label) {
  const first = tiles.first();
  const price = await first.locator(".pullPrice").innerText();
  await first.click();
  await details.waitFor();
  assert.match(
    await details.locator(".inspectOrigin").innerText(),
    /Pulled in Rip \d+ · \S/,
    label,
  );
  assert((await details.locator(".inspectPrice").innerText()).startsWith(price));
  await details.getByRole("button", { name: "Close", exact: true }).click();
  await details.waitFor({ state: "hidden" });
}
async function assertStorage(label) {
  assert.equal(await page.locator(".storageAlert").count(), 0, label);
  const entries = await page.evaluate(() =>
    Object.entries(localStorage).filter(([key]) => key.startsWith("riponomics/")),
  );
  const size = entries.reduce((sum, [k, v]) => sum + k.length + v.length, 0);
  assert(entries.length > 1, label + ": nothing was saved");
  assert(size < maxStorage, `${label}: localStorage holds ${size} characters`);
  for (const [key, text] of entries)
    assert.doesNotMatch(text, /"(packs|cards|player)":/, key + " stores cards");
  return size;
}
async function fits(label) {
  const diff = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  assert(diff <= 0, `${label}: horizontal overflow of ${diff}px`);
}
async function load() {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator(".ripCta:enabled").waitFor();
}

try {
  for (const [index, id] of boxes.entries()) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await load();
    await btn("Change box").click();
    await page.getByLabel("Choose a box", { exact: true }).selectOption(id);
    await page.locator(`.boxBar[data-box-id="${id}"]`).waitFor();
    await page.locator(".ripCta:enabled").waitFor();

    // Nothing to list yet.
    await openTab("Session");
    await page.locator(".readyStage").waitFor();
    assert.equal(await tiles.count(), 0, id);

    const rips = [];
    for (let i = 0; i < 3; i++) rips.push(await ripBox(i));
    await assertSession(rips, id + " after 3 rips");
    await assertFilters(id);
    await assertDetails(id);
    await fits(id + " desktop");
    if (index === 0) {
      fs.mkdirSync(path.dirname(screenshot), { recursive: true });
      await page.locator(".pullGrid img").evaluateAll((images) => {
        for (const image of images) image.loading = "eager";
      });
      await page.waitForFunction(() =>
        [...document.querySelectorAll(".pullGrid img")].every((i) => i.complete),
      );
      await page.screenshot({ path: screenshot, fullPage: true });
    }

    await openTab("This rip");
    assert.deepEqual(await readAllPrices(), rips[2], id + ": latest rip only");

    rips.push(await ripBox(3));
    await assertSession(rips, id + " after 4 rips");
    let size = await assertStorage(id);

    // The list is rebuilt from saved seeds.
    await load();
    await page.locator(`.boxBar[data-box-id="${id}"]`).waitFor();
    await tiles.first().waitFor();
    await assertSession(rips, id + " after reload");
    size = Math.max(size, await assertStorage(id + " after reload"));

    await page.setViewportSize({ width: 390, height: 844 });
    await fits(id + " mobile");
    await assertDetails(id + " mobile");
    await btn("Next page").click();
    await fits(id + " mobile page 2");

    await btn("Reset").click();
    await btn("Reset session").click();
    await page.locator(".readyStage").waitFor();
    for (const name of ["Session", "This rip"]) {
      await openTab(name);
      assert.equal(await tiles.count(), 0, `${id}: ${name} after reset`);
      assert(await page.locator(".readyStage").isVisible(), id);
    }
    await assertStorage(id + " after reset");
    console.log(`${id}: ${rips.flat().length} cards, ${size} characters saved`);
  }
  assert.deepEqual(errors, [], "Page or console errors");
  console.log("Session tab passed. Screenshot:", screenshot);
} finally {
  await browser.close();
}
