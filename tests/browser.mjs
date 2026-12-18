import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(5000);
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e);
  console.error(e);
});
const url = process.env.APP_URL || "http://127.0.0.1:3100/";
const btn = (name) => page.getByRole("button", { name, exact: true });
const link = (name) => page.getByRole("link", { name, exact: true });
const spend = () => page.locator(".numbers strong").first().innerText();
const snap = async (name) => {
  if (process.env.CAPTURE)
    await page.screenshot({
      path: process.env.CAPTURE + "/" + name + ".png",
      fullPage: true,
    });
};
async function fits() {
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
}
async function share(name) {
  await btn(name).click();
  const value = await page.getByLabel("Shareable summary").inputValue();
  for (const s of [
    "Demo · fictional data",
    "v1.0.0",
    "Hobby Box",
    "Simulated only",
    "Pennant League",
  ])
    assert(value.includes(s));
  await page.keyboard.press("Escape");
}
try {
  if (process.env.STANDALONE)
    await page.route("**/*", (route) =>
      route.request().url() === url
        ? route.fulfill({
            path: "dist/Riponomics.html",
            contentType: "text/html",
          })
        : route.abort(),
    );
  await page.goto(url);
  await page.locator(".primary:enabled").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const topps = "2026-topps-series-1-baseball-hobby",
    demo = "pennant-league-demo";
  const selectProduct = (key) =>
    page.getByLabel("Choose a box", { exact: true }).selectOption(key);
  async function shareHobby(name) {
    await btn(name).click();
    const value = await page.getByLabel("Shareable summary").inputValue();
    assert(
      value.includes("2026 Topps Series 1 Baseball") &&
        value.includes("Estimated pulls") &&
        !value.includes("Demo"),
    );
    await page.keyboard.press("Escape");
  }
  await fits();
  assert.equal(
    await page.getByLabel("Choose a box", { exact: true }).inputValue(),
    topps,
  );
  assert.equal(await page.locator(".badge").innerText(), "Estimated pulls");
  // Sport pills and option groups appear together, once there are two sports.
  assert.equal(
    await page.locator(".sports").count(),
    (await page.locator(".boxBar optgroup").count()) ? 1 : 0,
  );
  const facts = page.locator(".boxFacts");
  for (const text of ["Baseball", "Hobby Box", "20 packs × 12 cards"])
    await facts.getByText(text, { exact: true }).waitFor();
  await facts.getByText("+ 1 Silver Pack (not simulated)").waitFor();
  await facts.getByText("$239.94").waitFor();
  assert.equal(await page.getByLabel("Pack price (USD)").inputValue(), "12.00");
  await btn("Format details").click();
  await page
    .getByRole("dialog")
    .getByText(/FGC006544-DB\. 20 packs/)
    .waitFor();
  await page.keyboard.press("Escape");
  await page.getByText("9 / 350 base photos").waitFor();
  await snap("hobby-phone");
  await page.getByLabel("Pack price (USD)").fill("6.25");
  await btn("Rip pack").click();
  await page.locator(".playerCard.official").waitFor();
  await snap("hobby-card");
  await btn("Reveal all").click();
  assert.equal(await page.locator(".latest .item").count(), 12);
  await shareHobby("Share");
  await btn("Box").click();
  await page.getByLabel("Box price (USD)").fill("120");
  await btn("Rip box").click();
  await btn("Next card").click();
  const first = await page.locator(".playerCard").innerText();
  await page.reload();
  await btn("Next card").waitFor();
  assert.equal(await page.locator(".playerCard").innerText(), first);
  await btn("Reveal all").click();
  assert.equal(await page.locator(".latest .item").count(), 240);
  await page.locator(".highlights button").first().click();
  await page.getByRole("dialog", { name: "Card details" }).waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await spend(), "$126.25");
  await shareHobby("Share");
  await link("Chase").click();
  await page.getByLabel("Target").selectOption("Aaron Judge");
  await page.getByLabel("Single price (USD)").fill("7.50");
  await shareHobby("Share chase");
  await page.getByLabel("Chase by").selectOption("Exact card");
  await page.getByRole("searchbox").fill("#200 Shohei");
  assert.equal(await page.getByLabel("Target").inputValue(), "S126-Base-200");
  await fits();
  await page.getByLabel("Chase by").selectOption("Parallel");
  await page.getByLabel("Target").selectOption("Gold");
  assert.equal(
    await page.locator(".metrics strong").first().innerText(),
    "33.79%",
  );
  await link("Simulate").click();
  const start = Date.now();
  await btn("Simulate 10,000 boxes").click();
  await page.locator(".pullRates").waitFor();
  console.log(
    "Hobby 10,000 boxes to results incl. Playwright click",
    Date.now() - start,
    "ms",
  );
  await shareHobby("Share");
  assert.equal(await page.locator(".rate").count(), 31);
  await fits();
  await link("Rip packs").click();
  assert.equal(await spend(), "$126.25");
  await btn("Reset").click();
  await btn("Reset session").click();
  await btn("Pack").click();
  await page.setViewportSize({ width: 1366, height: 900 });
  await snap("hobby-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await selectProduct(demo);
  await page.locator(".primary:enabled").waitFor();
  // Switching swaps the configuration, prices, pack and coverage panels.
  await facts.getByText("6 packs × 8 cards", { exact: true }).waitFor();
  await facts.getByText("+ 1 bonus pack", { exact: true }).waitFor();
  assert.equal(await page.getByLabel("Pack price (USD)").inputValue(), "5.00");
  assert.equal(await page.locator(".artCoverage").count(), 0);
  await page.getByText("Price data · 144/144 priced").waitFor();
  assert.equal(await spend(), "$0.00");
  await fits();
  await snap("phone");
  const box = await btn("Rip pack").boundingBox();
  assert(box.y + box.height < 844);
  assert.equal(await btn("Reduce motion").getAttribute("aria-pressed"), "true");
  assert.equal(
    await page.locator(".badge").innerText(),
    "Demo · fictional data",
  );
  await btn("Box").click();
  await page.getByLabel("Box price (USD)").fill("100");
  await btn("Costs & fees").click();
  await page.getByLabel("Purchase tax").fill("5");
  await page.getByLabel("Inbound shipping").fill("5");
  await btn("Save costs").click();
  await btn("Rip box").focus();
  await page.keyboard.press("Enter");
  await btn("Next card").waitFor();
  assert.equal(await spend(), "$110.00");
  assert.equal(
    await page
      .locator(".playerCard")
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  await btn("Next card").click();
  await btn("Skip pack").click();
  await btn("Next pack").click();
  await snap("reveal");
  const card = await page.locator(".playerCard").innerText();
  await page.reload();
  await btn("Next card").waitFor();
  assert.equal(await page.locator(".playerCard").innerText(), card);
  await btn("Reveal all").click();
  await share("Share");
  await fits();
  await page.reload();
  await btn("Rip box").waitFor();
  assert.equal(await spend(), "$110.00");
  await link("Simulate").click();
  const run = btn("Simulate 10,000 boxes");
  await run.waitFor();
  await run.evaluate((e) => e.click());
  await btn("Cancel").evaluate((e) => e.click());
  await run.waitFor();
  assert.equal(await page.locator(".chart").count(), 0);
  await link("Rip packs").click();
  assert.equal(await spend(), "$110.00");
  await page.setViewportSize({ width: 1366, height: 900 });
  await link("Simulate").click();
  await run.waitFor();
  const numbers = await run.evaluate(async (e) => {
    const start = performance.now();
    let frames = 0;
    e.click();
    return new Promise((resolve, reject) => {
      const poll = () => {
        if (document.querySelector(".chart"))
          return resolve({
            elapsedMs: Math.round(performance.now() - start),
            frames,
          });
        if (performance.now() - start > 5000)
          return reject(Error("Worker timeout"));
        frames++;
        requestAnimationFrame(poll);
      };
      poll();
    });
  });
  console.log(browser.version(), "10,000-box worker click to chart", numbers);
  assert(numbers.frames > 1);
  await fits();
  await snap("batch");
  await share("Share");
  await btn("Simulate 1,000 boxes").click();
  await page.locator(".chart").waitFor();
  await link("Chase").click();
  await page.getByLabel("Chase by").selectOption("Parallel");
  await page.getByLabel("Target").selectOption("Autograph");
  assert.equal(
    await page.locator(".metrics strong").first().textContent(),
    "100.00%",
  );
  await page.getByLabel("Single price (USD)").fill("45");
  await share("Share chase");
  await page.getByLabel("Chase by").selectOption("Player");
  await snap("chase");
  await link("Rip packs").click();
  assert.equal(await spend(), "$110.00");
  await btn("Reset").click();
  await btn("Cancel").click();
  assert.equal(await spend(), "$110.00");
  await btn("Reset").click();
  await btn("Reset session").click();
  await btn("Pack").click();
  await snap("desktop");
  await btn("Rip pack").click();
  await btn("Reveal all").click();
  assert.equal(await spend(), "$5.00");
  await page.getByRole("button", { name: /Price data/ }).click();
  await page.locator("input[type=file]").setInputFiles({
    name: "partial.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      fs
        .readFileSync("public/prices.csv", "utf8")
        .split("\n")
        .slice(0, 2)
        .join("\n"),
    ),
  });
  await page.getByText("Price data · 1/144 priced").waitFor();
  await link("Simulate").click();
  await btn("Simulate 1,000 boxes").click();
  await page.getByText("Unavailable", { exact: true }).waitFor();
  await page
    .getByRole("combobox", { name: "Choose a box" })
    .selectOption(topps);
  await page.locator(".realBadge").first().waitFor();
  await link("Rip packs").click();
  assert.equal(await spend(), "$0.00");
  await link("Explore checklist and sources").click();
  await page.getByRole("searchbox").fill("mike trout");
  await page.getByText("#350", { exact: true }).waitFor();
  await page.setViewportSize({ width: 320, height: 640 });
  await fits();
  await link("Back to simulator").click();
  await selectProduct(demo);
  await btn("Rip pack").waitFor();
  await fits();
  await link("Chase").click();
  await btn("Share chase").waitFor();
  await fits();
  assert.deepEqual(errors, []);
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
