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
page.setDefaultTimeout(10000);
const errors = [];
const imageErrors = [];
page.on("pageerror", (e) => {
  errors.push(e);
  console.error(e);
});
page.on("console", (message) => {
  if (message.type() !== "error") return;
  if (process.env.STANDALONE && /ERR_FAILED/.test(message.text())) return;
  errors.push(message.text());
  console.error(message.text(), message.location().url);
});
page.on("response", (res) => {
  const ct = res.headers()["content-type"] || "";
  const reqUrl = res.url();
  if (
    (ct.startsWith("image/") || /\.(webp|png|jpe?g|gif)(\?|$)/i.test(reqUrl)) &&
    res.status() >= 400
  ) {
    imageErrors.push(`${res.status()} ${reqUrl}`);
    console.error("IMAGE HTTP ERROR:", res.status(), reqUrl);
  }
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
async function assertAllCardPhotosLoaded(boxId) {
  // Zero SVG fallback cards allowed anywhere in the app.
  const svgCount = await page.locator(".svgCard").count();
  assert.equal(svgCount, 0, `${boxId}: expected 0 .svgCard elements, got ${svgCount}`);

  if (process.env.STANDALONE) return;

  // Wait for every rendered card image (and box photo) to finish loading cleanly.
  await page.waitForFunction(
    () => {
      const imgs = [...document.querySelectorAll(".playerCard img, .pullGrid img, img.packetPhoto")];
      return imgs.length > 0 && imgs.every((img) => img.complete && img.naturalWidth > 0);
    },
    null,
    { timeout: 10000 },
  );
  const stats = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll(".playerCard img, .pullGrid img")];
    return {
      total: imgs.length,
      broken: imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute("src")),
    };
  });
  assert(stats.total > 0, `${boxId}: expected rendered card <img> elements`);
  assert.deepEqual(stats.broken, [], `${boxId}: broken card images: ${stats.broken.join(", ")}`);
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

  const topps = "2026-topps-series-1-baseball-hobby";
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

  const pills = page.getByRole("group", { name: "Filter by sport" });
  const pill = (name) => pills.getByRole("button", { name, exact: true });
  const groups = () =>
    page
      .locator(".boxBar optgroup")
      .evaluateAll((all) =>
        all.map((g) => [g.label, g.querySelectorAll("option").length]),
      );
  // Demo box is hidden from the user-facing selector; only the 11 real boxes appear.
  const everyGroup = [
    ["Baseball", 6],
    ["Football", 3],
    ["Basketball", 1],
    ["Hockey", 1],
  ];
  assert.deepEqual(await pills.getByRole("button").allInnerTexts(), [
    "All",
    "Baseball",
    "Football",
    "Basketball",
    "Hockey",
  ]);
  assert.equal(await pill("All").getAttribute("aria-pressed"), "true");
  assert.deepEqual(await groups(), everyGroup);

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
  await page.getByText("350 / 350 base photos").waitFor();
  await snap("hobby-phone");

  await page.getByLabel("Pack price (USD)").fill("6.25");
  await btn("Rip pack").click();
  await page.locator(".playerCard.photo").waitFor();
  await assertAllCardPhotosLoaded(topps);
  await snap("hobby-card");
  await btn("Reveal all").click();
  assert.equal(await page.locator(".latest .item").count(), 12);
  await assertAllCardPhotosLoaded(topps);
  await shareHobby("Share");

  await btn("Box").click();
  await page.getByLabel("Box price (USD)").fill("120");
  await btn("Rip box").click();
  await btn("Next card").click();
  const first = await page.locator(".playerCard img").getAttribute("alt");
  await page.reload();
  await btn("Next card").waitFor();
  assert.equal(await page.locator(".playerCard img").getAttribute("alt"), first);
  await btn("Reveal all").click();
  assert.equal(await page.locator(".latest .item").count(), 240);
  assert.equal(await page.locator(".pullGrid .pullTile").count(), 10);
  await assertAllCardPhotosLoaded(topps);
  const itemPrices = await page
    .locator(".latest .item > b")
    .evaluateAll((els) =>
      els.map((el) => {
        const m = el.textContent?.match(/\$([\d,]+\.\d{2})/);
        return m ? Number(m[1].replace(/,/g, "")) : -1;
      }),
    );
  for (let i = 1; i < itemPrices.length; i++) {
    assert(
      itemPrices[i - 1] >= itemPrices[i],
      "Expected highest-to-lowest sorting at index " + i,
    );
  }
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

  // Every other real hobby box (10 boxes): rip pack + rip full box, verify
  // 0 .svgCard elements, 100% loaded card photos, and price templates.
  await page.getByRole("button", { name: /Price data/ }).waitFor();
  for (const { id, sport, ...entry } of JSON.parse(
    fs.readFileSync("data/boxes/index.json", "utf8"),
  )) {
    const data = JSON.parse(fs.readFileSync(entry.file, "utf8"));
    const bonus = (data.model.bonusPacks ?? []).reduce(
      (n, b) => n + b.packsPerBox,
      0,
    );
    const variantCount = new Set(data.model.cards.map((c) => c.parallel)).size;
    await pill(sport).click();
    assert.equal(await pill(sport).getAttribute("aria-pressed"), "true");
    assert.equal(await pill("All").getAttribute("aria-pressed"), "false");
    const listed = await groups();
    assert.deepEqual(
      listed.filter(([label]) => label !== "Selected"),
      everyGroup.filter(([label]) => label === sport),
    );
    await selectProduct(id);
    assert(!(await groups()).some(([label]) => label === "Selected"));
    await facts.getByText(sport, { exact: true }).waitFor();
    await facts
      .getByText(`${data.packsPerBox} packs × ${data.cardsPerPack} cards`, {
        exact: true,
      })
      .waitFor();
    await facts.getByText("$" + data.marketPrice).waitFor();
    assert.equal(await facts.getByText(/Silver Pack/).count(), bonus ? 1 : 0);
    await fits();

    await btn("Pack").click();
    await btn("Rip pack").click();
    await btn("Reveal all").click();
    assert.equal(
      await page.locator(".latest .item").count(),
      data.cardsPerPack,
    );
    await assertAllCardPhotosLoaded(id);

    await btn("Box").click();
    assert.equal(
      await page.getByLabel("Box price (USD)").inputValue(),
      String(data.marketPrice),
    );
    await btn("Rip box").click();
    await btn("Reveal all").click();
    assert.equal(await page.locator(".latest .item").count(), data.totalCards);
    await assertAllCardPhotosLoaded(id);
    assert.equal(
      await page.locator(".latest .bonusBreakdown").count(),
      bonus ? 1 : 0,
    );
    if (bonus) {
      const bonusVals = await page
        .locator(".latest .bonusBreakdown dd")
        .allInnerTexts();
      assert.deepEqual(bonusVals.slice(0, 3), [
        String(bonus),
        String(4 * bonus),
        String(4 * bonus),
      ]);
      assert.match(bonusVals[3], /^\$\d[\d,]*\.\d{2}$/);
    }
    await btn("Share").click();
    const text = await page.getByLabel("Shareable summary").inputValue();
    assert(text.includes("Estimated pulls") && !/NaN|undefined/.test(text));
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: /Price data/ }).click();
    const template = page.getByRole("link", { name: /price template/ });
    const href = await template.getAttribute("href");
    assert.equal(href, `/price-templates/${id}.csv`);
    assert.equal(await template.getAttribute("download"), id + ".csv");
    if (!process.env.STANDALONE) {
      const response = await page.request.get(new URL(href, url).href);
      assert(response.ok());
      assert((await response.text()).includes(data.model.cards[0].id + ",raw,USD"));
    }
    await page.locator("input[type=file]").setInputFiles({
      name: id + ".csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        fs
          .readFileSync("public" + href, "utf8")
          .replaceAll(/\d+\.\d{2}$/gm, "30.00"),
      ),
    });
    const count = data.model.cards.length;
    await page.getByText(`Price data · ${count}/${count} priced`).waitFor();
    await btn("Rip box").click();
    await btn("Reveal all").click();
    const gross = (30 * data.totalCards).toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });
    assert.equal(
      await page.locator(".latest .metrics strong").nth(1).innerText(),
      gross,
    );

    await link("Simulate").click();
    await btn("Simulate 1,000 boxes").click();
    await page.locator(".pullRates").waitFor();
    assert.equal(await page.locator(".rate").count(), variantCount - 1);
    assert.equal(
      await page.locator(".pullRates .bonusBreakdown").count(),
      bonus ? 1 : 0,
    );
    await link("Chase").click();
    await btn("Share chase").waitFor();
    const main = await page.locator("main").innerText();
    assert(!/NaN|undefined|Infinity|Unspecified/.test(main), id);
    await fits();
    await link("Rip packs").click();
  }

  await page.setViewportSize({ width: 1280, height: 900 });
  await snap("dataset-desktop");
  await link("Explore checklist and sources").click();
  await page
    .getByRole("heading", { name: "2026/27 Upper Deck Series 1 Hockey" })
    .waitFor();
  await page.getByText("Advertised box contents").waitFor();
  await snap("dataset-guide");
  await link("Back to simulator").click();
  await page.locator(".primary:enabled").waitFor();
  await pill("All").click();
  assert.deepEqual(await groups(), everyGroup);
  await selectProduct(topps);
  await page.locator(".artCoverage").waitFor();

  await link("Explore checklist and sources").click();
  await page.getByRole("searchbox").fill("mike trout");
  await page.getByText("#350", { exact: true }).waitFor();
  await page.setViewportSize({ width: 320, height: 640 });
  await fits();

  assert.deepEqual(errors, []);
  assert.deepEqual(imageErrors, []);
  console.log("Browser checks passed across all 11 real hobby boxes (0 SVG cards, 0 broken images)");
} finally {
  await browser.close();
}
