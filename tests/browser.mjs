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
page.setDefaultTimeout(12000);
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
const spend = () => page.locator(".stageNumbers strong").first().innerText();

async function fits() {
  const diff = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  assert(diff === 0, "Horizontal overflow detected: " + diff + "px");
}

async function assertAllCardPhotosLoaded(boxId) {
  // The old illustrated SVG cards must never come back.
  const svgCount = await page.locator(".svgCard").count();
  assert.equal(
    svgCount,
    0,
    `${boxId}: expected 0 .svgCard elements, got ${svgCount}`,
  );

  await fits();
  await page.locator(".pullGrid img").evaluateAll((images) => {
    for (const image of images) image.loading = "eager";
  });

  // Every photo loads. A grid of only placeholders has nothing to wait for.
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll(".pullGrid img")].every(
        (img) => img.complete && img.naturalWidth > 0,
      ),
    null,
    { timeout: 12000 },
  );
  const stats = await page.evaluate(() => {
    const loaded = (img) => img.complete && img.naturalWidth > 0;
    const all = (selector) => [...document.querySelectorAll(selector)];
    const imgs = all(".pullGrid img");
    const fillers = all(".pullGrid .fillerCard");
    const frames = all(".pullGrid .pullCardFrame");
    return {
      total: imgs.length + fillers.length,
      tiles: all(".pullGrid .pullTile").length,
      frames: frames.length,
      empty: frames.filter(
        (frame) =>
          !frame.querySelector(".fillerCard") &&
          ![...frame.querySelectorAll("img")].some(loaded),
      ).length,
      broken: imgs
        .filter((img) => !loaded(img))
        .map((img) => img.getAttribute("src")),
      overflowing: fillers
        .filter((card) => {
          const face = card.querySelector(".fillerFace");
          return (
            face.scrollHeight > face.clientHeight ||
            face.scrollWidth > face.clientWidth
          );
        })
        .map((card) => card.getAttribute("aria-label")),
    };
  });
  assert(stats.total > 0, `${boxId}: expected rendered cards`);
  assert.equal(stats.frames, stats.tiles, `${boxId}: tiles without a card`);
  assert.equal(stats.empty, 0, `${boxId}: cards without a photo or placeholder`);
  assert.deepEqual(
    stats.broken,
    [],
    `${boxId}: broken card images: ${stats.broken.join(", ")}`,
  );
  assert.deepEqual(stats.overflowing, [], `${boxId}: placeholder text overflows`);
}

/** Opens "Share rip" for the current opening and checks the PNG and controls. */
async function assertShareRip(boxId) {
  await btn("Share rip").click();
  const dialog = page.getByRole("dialog", { name: "Share rip" });
  const preview = dialog.locator(".sharePreview img");
  await preview.waitFor();
  const image = await preview.evaluate(async (img) => {
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const colors = new Set();
    for (let i = 0; i < data.length; i += 4)
      colors.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    return {
      png: img.src.startsWith("data:image/png;base64,"),
      width: img.naturalWidth,
      height: img.naturalHeight,
      colors: colors.size,
    };
  });
  assert(image.png, `${boxId}: share preview is not a PNG data URL`);
  assert.deepEqual([image.width, image.height], [1200, 675], boxId);
  assert(image.colors > 50, `${boxId}: share preview looks blank`);

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    dialog.getByRole("button", { name: "Download PNG", exact: true }).click(),
  ]);
  assert.equal(download.suggestedFilename(), `riponomics-${boxId}-rip.png`);

  // Either result is fine: clipboard access depends on the browser.
  await dialog.getByRole("button", { name: "Copy image", exact: true }).click();
  await dialog
    .getByRole("status")
    .filter({ hasText: /Copied!|Download PNG instead/ })
    .waitFor();

  const post = dialog.getByRole("link", { name: "Post on X", exact: true });
  assert.equal(await post.getAttribute("target"), "_blank");
  const intent = new URL(await post.getAttribute("href"));
  assert.equal(intent.origin + intent.pathname, "https://x.com/intent/tweet");
  const text = intent.searchParams.get("text");
  for (const part of ["Spent $", "Pulled ", "Net ", "ROI ", "Top hit: "])
    assert(text.includes(part), `${boxId}: post is missing "${part}"`);
  assert(text.length <= 256, `${boxId}: post is too long for X`);
  assert(intent.searchParams.get("url"), `${boxId}: post has no site link`);
  await fits();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
}

const boxIndex = JSON.parse(fs.readFileSync("data/boxes/index.json", "utf8"));

try {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator(".ripCta:enabled").waitFor();
  await page.evaluate(() => document.fonts.ready);

  const topps = "2026-topps-series-1-baseball-hobby";
  const openPicker = () => btn("Change box").click();
  const closeDialog = () => page.keyboard.press("Escape");
  const selectProduct = async (key) => {
    await page.getByLabel("Choose a box", { exact: true }).selectOption(key);
    if (await page.getByRole("dialog").isVisible()) await closeDialog();
    await page.locator('.boxBar[data-box-id="' + key + '"]').waitFor();
  };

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
    await page
      .locator(".badge:visible")
      .filter({ hasText: "Estimated pulls" })
      .count(),
    0,
  );
  await openPicker();
  assert.equal(
    await page.getByLabel("Choose a box", { exact: true }).inputValue(),
    topps,
  );

  const pills = page.getByRole("group", { name: "Filter by sport" });
  const pill = (name) => pills.getByRole("button", { name, exact: true });
  const groups = () =>
    page
      .locator("dialog optgroup")
      .evaluateAll((all) =>
        all.map((g) => [g.label, g.querySelectorAll("option").length]),
      );
  // The index lists every real box except the default Series 1 box.
  const sportCounts = { Baseball: 1 };
  for (const { sport } of boxIndex)
    sportCounts[sport] = (sportCounts[sport] ?? 0) + 1;
  const everyGroup = [
    "Baseball",
    "Football",
    "Basketball",
    "Hockey",
    "Multi-sport",
    "Racing",
  ]
    .filter((name) => sportCounts[name])
    .map((name) => [name, sportCounts[name]]);
  assert.deepEqual(await pills.getByRole("button").allInnerTexts(), [
    "All",
    ...everyGroup.map(([name]) => name),
  ]);
  assert.equal(await pill("All").getAttribute("aria-pressed"), "true");
  assert.deepEqual(await groups(), everyGroup);
  await closeDialog();

  const facts = page.locator(".boxFacts");
  for (const text of ["Baseball", "Hobby Box", "20 packs × 12 cards"])
    await facts.getByText(text, { exact: true }).waitFor();
  await page.setViewportSize({ width: 1440, height: 900 });
  await facts.getByText("+ 1 Silver Pack (not simulated)").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await facts.getByText("$239.94").waitFor();
  await btn("Format details").click();
  await page
    .getByRole("dialog")
    .getByText(/FGC006544-DB\. 20 packs/)
    .waitFor();
  await page.keyboard.press("Escape");
  await page.getByText("350 / 350 base photos").waitFor();

  // Test Single Pack instant rip
  await btn("Pack").click();
  await btn("Settings").click();
  await page.getByLabel("Pack price (USD)").fill("6.25");
  await closeDialog();
  await btn("Rip pack").click();
  assert.equal(await page.locator(".pullGrid .pullTile").count(), 12);
  await assertAllCardPhotosLoaded(topps);
  await shareHobby("Share receipt");

  // Test Full Box instant rip + highest-to-lowest sorting + filters + card modal
  await btn("Box").click();
  await btn("Settings").click();
  await page.getByLabel("Box price (USD)").fill("120");
  await closeDialog();
  await btn("Rip box").click();
  assert.equal(await page.locator(".pullGrid .pullTile").count(), 20);
  await assertAllCardPhotosLoaded(topps);

  const tilePrices = await page
    .locator(".pullGrid .pullPrice")
    .evaluateAll((els) =>
      els.map((el) => {
        const m = el.textContent?.match(/\$([\d,]+\.\d{2})/);
        return m ? Number(m[1].replace(/,/g, "")) : -1;
      }),
    );
  for (let i = 1; i < tilePrices.length; i++) {
    assert(
      tilePrices[i - 1] >= tilePrices[i],
      "Expected highest-to-lowest sorting at index " + i,
    );
  }

  // Test Card Details modal on tap
  await page.locator(".pullGrid .pullTile").first().click();
  await page.getByRole("dialog", { name: "Card details" }).waitFor();
  await page.keyboard.press("Escape");

  // Test Session toggle
  await page.getByRole("tab", { name: /Session/ }).click();
  assert.equal(await spend(), "$126.25");
  await page.getByRole("tab", { name: "This rip" }).click();
  assert.equal(await spend(), "$120.00");

  // Test Chase calculator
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

  // Test Simulate 10,000 boxes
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

  // Back to Rip + Reset
  await link("Rip").click();
  await btn("Reset").click();
  await btn("Reset session").click();

  // Verify every real hobby box: instant pack + box rip,
  // 0 .svgCard elements, a photo or placeholder on every card, and default prices.
  for (const { id, sport, ...entry } of boxIndex) {
    const data = JSON.parse(fs.readFileSync(entry.file, "utf8"));
    const bonus = (data.model.bonusPacks ?? []).reduce(
      (n, b) => n + b.packsPerBox,
      0,
    );
    await openPicker();
    await pill(sport).click();
    assert.equal(await pill(sport).getAttribute("aria-pressed"), "true");
    await selectProduct(id);
    if (id === "2026-topps-allen-ginter-baseball-hobby") {
      const mark = page.locator(".setThumb.boxThumbFallback");
      await mark.waitFor();
      assert(
        await mark.evaluate(
          (el) => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth,
        ),
        "Allen & Ginter mark overflows its thumbnail",
      );
    }
    await facts.getByText(sport, { exact: true }).waitFor();
    await fits();

    await btn("Pack").click();
    await btn("Rip pack").click();
    assert.equal(
      await page.locator(".pullGrid .pullTile").count(),
      Math.min(20, data.cardsPerPack),
    );
    await assertAllCardPhotosLoaded(id);

    await btn("Box").click();
    await btn("Settings").click();
    assert.equal(
      await page.getByLabel("Box price (USD)").inputValue(),
      data.marketPrice.toFixed(2),
    );
    await closeDialog();
    await btn("Rip box").click();
    assert.equal(
      await page.locator(".pullGrid .pullTile").count(),
      Math.min(20, data.totalCards),
    );
    await assertAllCardPhotosLoaded(id);
    assert.equal(await page.locator(".bonusBreakdown").count(), bonus ? 1 : 0);
    await assertShareRip(id);
    await fits();
  }

  // Verify desktop viewport + zero overflow
  await page.setViewportSize({ width: 1440, height: 900 });
  await fits();
  await openPicker();
  await pill("All").click();
  await selectProduct(topps);
  await btn("Rip box").click();
  await assertAllCardPhotosLoaded(topps);
  await fits();

  // Verify /how-it-works page
  await link("Checklist & sources").click();
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole("searchbox").fill("mike trout");
  await page.getByText("#350", { exact: true }).waitFor();
  await fits();

  assert.deepEqual(errors, []);
  assert.deepEqual(imageErrors, []);
  console.log(
    `Browser checks passed across all ${boxIndex.length + 1} real hobby boxes (0 SVG cards, 0 broken images, 0 overflow)`,
  );
} finally {
  await browser.close();
}
