// Checks the ledger note, the chase card picker, how Settings closes, and the
// spelling of Paul O'Neill in a running app:
//   APP_URL=http://127.0.0.1:3100 node tests/ui-followups.e2e.mjs
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";

const url = (process.env.APP_URL || "http://127.0.0.1:3100").replace(/\/$/, "");
const shots = process.env.SHOTS;
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(12000);
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const btn = (name) => page.getByRole("button", { name, exact: true });
const link = (name) => page.getByRole("link", { name, exact: true });
const settings = page.getByRole("dialog", { name: "Settings", exact: true });
const ready = () => page.locator(".ripCta:enabled").waitFor();
const current = (name) =>
  page.locator(`nav a[aria-current="page"]`, { hasText: name }).waitFor();
async function openSettings() {
  await ready();
  await btn("Settings").click();
  await settings.waitFor();
}
/** No dialog may be left open, and the page must respond to clicks again. */
async function assertClosed(where) {
  await settings.waitFor({ state: "detached" }).catch(() => {
    throw Error("Settings stayed open: " + where);
  });
  assert.equal(await page.locator("dialog[open]").count(), 0, where);
}

try {
  // Ledger note
  await page.goto(url + "/#rip", { waitUntil: "networkidle" });
  await ready();
  const note = () => page.locator(".ledgerNote").innerText();
  await btn("Box").click();
  await btn("Rip box").click();
  await page.locator(".pullGrid .pullTile").first().waitFor();
  for (const name of ["This rip", "Session"]) {
    await page.getByRole("tab", { name, exact: true }).click();
    const text = await note();
    assert.match(
      text,
      /^Net proceeds counts cards ≥ \$2\.00 after 12% fees & \$1\.00\/card shipping & supplies \(\d+ sellable\)\./,
    );
    assert.doesNotMatch(text, /net proceeds\)/);
  }
  await openSettings();
  await btn("Costs & fees").click();
  await page.getByLabel("Sell lower-value cards in bulk").check();
  await btn("Save costs").click();
  await page.keyboard.press("Escape");
  await assertClosed("Escape");
  assert.match(await note(), /\(\d+ sellable · \d+ sold in bulk\)\./);

  // Chase card picker
  await link("Chase").click();
  const target = page.getByRole("combobox", { name: "Target", exact: true });
  const options = page.getByRole("listbox").getByRole("option");
  const status = page.locator(".cardPickerList [role=status]");
  const price = page.getByLabel("Single price (USD)");
  const chance = page.locator(".experiment .metrics strong").first();
  const ohtani = "#200 Shohei Ohtani · Gold /2026";
  await target.waitFor();
  assert.equal(await target.inputValue(), ohtani);
  assert.equal(await page.getByLabel("Chase by").inputValue(), "Exact card");
  assert.match(await price.inputValue(), /^\d+\.\d{2}$/);
  const initial = [await price.inputValue(), await chance.innerText()];
  console.log("Default chase:", ohtani, initial);
  const nodes = () => page.locator("select option").count();
  assert((await nodes()) < 100, "Chase has " + (await nodes()) + " options");
  assert.equal(await options.count(), 0);

  await target.click();
  assert.equal(await target.getAttribute("aria-expanded"), "true");
  assert.equal(await options.count(), 50);
  assert.equal(await options.first().innerText(), ohtani);
  assert.match(
    await status.innerText(),
    /^Showing 50 of [\d,]+ matches — type to narrow$/,
  );
  if (shots) await page.screenshot({ path: shots + "/picker-mobile.png" });

  // Words match in any order, and Escape keeps the target.
  await target.fill("gold judge");
  for (const text of await options.allInnerTexts())
    assert.match(text, /Judge.*Gold/);
  await page.keyboard.press("Escape");
  assert.equal(await options.count(), 0);
  assert.equal(await target.inputValue(), ohtani);
  assert.deepEqual([await price.inputValue(), await chance.innerText()], initial);

  // Typing replaces the shown name. Arrow keys move, Enter chooses.
  await page.keyboard.type("#1");
  assert.match(await options.first().innerText(), /^#1 /);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  const second = options.nth(1);
  assert.equal(
    await target.getAttribute("aria-activedescendant"),
    await second.getAttribute("id"),
  );
  const name = await second.innerText();
  await page.keyboard.press("Enter");
  assert.equal(await target.inputValue(), name);
  assert.equal(await target.getAttribute("aria-expanded"), "false");

  // A choice drops an edited price and updates the odds.
  await price.fill("123.45");
  await target.fill("#200 Shohei");
  await page
    .getByRole("option", { name: "#200 Shohei Ohtani · Base", exact: true })
    .click();
  assert.notEqual(await price.inputValue(), "123.45");
  assert.notEqual(await chance.innerText(), initial[1]);
  await page.getByText("At least one #200 Shohei Ohtani · Base among").waitFor();
  await target.fill(ohtani);
  await page.keyboard.press("Enter");
  assert.deepEqual([await price.inputValue(), await chance.innerText()], initial);

  await target.fill("no such card");
  assert.match(await status.innerText(), /^No matches/);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  assert.equal(await target.inputValue(), ohtani);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
    0,
  );
  if (shots) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await target.click();
    await page.keyboard.type("ohtani");
    await page.screenshot({ path: shots + "/picker-desktop.png" });
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 390, height: 844 });
  }

  // Paul O'Neill in the picker and the player list
  await target.fill("o'neill");
  const titles = await options.allInnerTexts();
  assert(titles.length > 0);
  for (const title of titles) assert.match(title, /Paul O'Neill/);
  await page.keyboard.press("Escape");
  await page.getByLabel("Chase by").selectOption("Player");
  const players = await page
    .getByLabel("Target")
    .locator("option")
    .allInnerTexts();
  assert(players.includes("Paul O'Neill"));
  assert.doesNotMatch(players.join("\n"), /\bO['’][a-z]/);

  // Back to another tab
  await link("Rip").click();
  await openSettings();
  await page.goBack();
  await current("Chase");
  await assertClosed("Back to #chase");
  await page.goForward();
  await current("Rip");
  await assertClosed("Forward to #rip");

  // Back with a second dialog open on top of Settings
  await openSettings();
  await btn("Costs & fees").click();
  await page.goBack();
  await current("Chase");
  await assertClosed("Back from Costs & fees");

  // Back to an entry with the same hash: popstate without hashchange
  await link("Rip").click();
  await ready();
  await page.evaluate(() => {
    window.hashChanges = 0;
    addEventListener("hashchange", () => window.hashChanges++);
    history.pushState(history.state, "", location.href);
  });
  await openSettings();
  await page.goBack();
  await assertClosed("Back to the same hash");
  await current("Rip");
  assert.equal(await page.evaluate(() => window.hashChanges), 0);

  // Back from "#rip" to "/", which both show Rip
  await page.goto("about:blank");
  await page.goto(url + "/", { waitUntil: "networkidle" });
  await link("Rip").click();
  await openSettings();
  await page.goBack();
  await assertClosed("Back from #rip to /");
  await current("Rip");

  // Back leaves the app, then Forward returns to it
  await openSettings();
  await page.goBack();
  assert.equal(page.url(), "about:blank");
  await page.goForward();
  await ready();
  await assertClosed("leaving and returning");

  // Back to Methodology, then Forward
  await page.goto(url + "/how-it-works", { waitUntil: "networkidle" });
  await link("Rip").click();
  await openSettings();
  await page.goBack();
  await page.waitForURL("**/how-it-works");
  await page.goForward();
  await ready();
  await assertClosed("Methodology and returning");

  // The open dialog blocks the tabs for a mouse, so switch as a link would.
  for (const [hash, name] of [
    ["#simulate", "Simulate"],
    ["#chase", "Chase"],
  ]) {
    await openSettings();
    await page.evaluate((hash) => {
      document.querySelector(`nav a[href="/${hash}"]`).click();
    }, hash);
    await current(name);
    await assertClosed("switching to " + name);
    await link("Rip").click();
    await current("Rip");
    await assertClosed("switching back to Rip");
  }

  assert.deepEqual(errors, []);
  console.log("UI follow-up checks passed");
} finally {
  await browser.close();
}
