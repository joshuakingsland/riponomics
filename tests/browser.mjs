import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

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
  assert.deepEqual([image.width, image.height], [1080, 1350], boxId);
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
  for (const part of ["Spent $", "Gross value ", "Net proceeds ", "Profit / loss ", "ROI "])
    assert(text.includes(part), `${boxId}: post is missing "${part}"`);
  for (const part of ["Pulled $", "Net $"])
    assert(!text.includes(part), `${boxId}: post contains "${part}"`);
  // A plain base card can be the most valuable pull, but it is not a hit.
  assert.match(text, /Top (hit|pull): /, boxId);
  assert.doesNotMatch(text, /Top hit: .* Base( \(|$)/m, boxId);
  assert(text.length <= 256, `${boxId}: post is too long for X`);
  assert(intent.searchParams.get("url"), `${boxId}: post has no site link`);
  await fits();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
}

const dynasty = "2025-topps-dynasty-baseball-hobby";
const treasures = "2025-panini-national-treasures-football-hobby";
const maxStorage = 100_000;
const storageSizes = () =>
  page.evaluate(() =>
    Object.fromEntries(
      Object.entries(localStorage).map(([k, v]) => [k, k.length + v.length]),
    ),
  );

/** Saving must work, and stay far from the 5 MB all boxes share. */
async function assertStorage(boxId) {
  assert.equal(
    await page.locator(".storageAlert").count(),
    0,
    `${boxId}: local storage warning shown`,
  );
  const sizes = await storageSizes();
  const total = Object.values(sizes).reduce((a, b) => a + b, 0);
  assert(total < maxStorage, `${boxId}: localStorage holds ${total} characters`);
  return sizes;
}

/** Every visible plain base card must be free of HIT and CHASE badges. */
async function assertNoBaseHits(boxId) {
  // Dynasty "Base" cards are autographed patches, so they may have one.
  if (boxId === dynasty) return;
  const wrong = await page
    .locator(".pullGrid .pullTile:has(.pullBadge) .pullMeta small")
    .evaluateAll((all) =>
      all.map((el) => el.textContent).filter((s) => /(^| )Base$/.test(s)),
    );
  assert.deepEqual(wrong, [], `${boxId}: base cards tagged as hits`);
}

const vague =
  /Autograph, relic, rip or printing plate|Autograph or relic|Insert or insert parallel/i;

/** No visible text, tooltip, alt text or aria-label may use a vague slot name. */
async function assertNoVagueText(where) {
  const text = await page.evaluate(() =>
    [
      document.body.innerText,
      ...[...document.querySelectorAll("[aria-label], [alt], [title]")].flatMap(
        (el) => ["aria-label", "alt", "title"].map((a) => el.getAttribute(a)),
      ),
    ].join("\n"),
  );
  // Match case-insensitively: filler labels are uppercased by CSS.
  assert.equal(vague.exec(text)?.[0], undefined, where);
}

/** Checks every page of the opening, and the details of its top and last card. */
async function assertSpecificTypes(boxId) {
  const details = page.getByRole("dialog", { name: "Card details" });
  for (let n = 1; ; n++) {
    await assertNoVagueText(`${boxId} page ${n}`);
    const tiles = page.locator(".pullGrid .pullTile");
    for (const tile of [tiles.first(), tiles.last()]) {
      await tile.click();
      await details.waitFor();
      await assertNoVagueText(`${boxId} card details`);
      await page.keyboard.press("Escape");
      await details.waitFor({ state: "hidden" });
    }
    const next = btn("Next page");
    if (!(await next.count()) || (await next.isDisabled())) break;
    await next.click();
  }
  await btn("Share receipt").click();
  const receipt = await page.getByLabel("Shareable summary").inputValue();
  assert.doesNotMatch(receipt, vague, `${boxId}: receipt`);
  await page.keyboard.press("Escape");
}

/**
 * Cards to inspect, each with a seed whose box contains it. Seeds are searched
 * here so the checks survive changes to the checklists.
 */
const inspections = JSON.parse(
  execFileSync(
    process.execPath,
    ["--import", "tsx", "tests/findSeeds.ts"],
    { encoding: "utf8" },
  ),
);

/** Opens the box with a fixed seed and returns the tile of one card. */
async function ripFor({ seed, number, player }) {
  await page.evaluate((seed) => {
    const real = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (array) => {
      crypto.getRandomValues = real;
      array[0] = seed;
      return array;
    };
  }, seed);
  await btn("Rip box").click();
  await page.getByText(`Seed ${seed}`).first().waitFor();
  const tile = page
    .locator(".pullGrid .pullTile")
    .filter({ has: page.getByText(player, { exact: true }) })
    .filter({ hasText: `#${number} · ` })
    .first();
  while (!(await tile.count())) await btn("Next page").click();
  return tile;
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

  await assertSpecificTypes(topps);
  await btn("All (240)").click();

  // Test Card Details modal on tap
  await page.locator(".pullGrid .pullTile").first().click();
  const details = page.getByRole("dialog", { name: "Card details" });
  await details.waitFor();
  assert.doesNotMatch(
    await details.locator(".inspectOrigin").innerText(),
    /Thin|Stale|· *$/,
  );
  await page.keyboard.press("Escape");

  // Test Session toggle
  await page.getByRole("tab", { name: /Session/ }).click();
  assert.equal(await spend(), "$126.25");
  await page.getByRole("tab", { name: "This rip" }).click();
  assert.equal(await spend(), "$120.00");

  // Test Chase calculator
  await link("Chase").click();
  await page.getByLabel("Chase by").selectOption("Player");
  await page.getByLabel("Target").selectOption("Aaron Judge");
  await page.getByLabel("Single price (USD)").fill("7.50");
  await shareHobby("Share chase");
  await page.getByLabel("Chase by").selectOption("Exact card");
  await page.getByLabel("Target").fill("#200 Shohei");
  await page
    .getByRole("option", { name: "#200 Shohei Ohtani · Base", exact: true })
    .click();
  assert.equal(
    await page.getByLabel("Target").inputValue(),
    "#200 Shohei Ohtani · Base",
  );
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
      // Allen & Ginter now ships real box art; only check the fallback mark if shown.
      if (await mark.count())
        assert(
          await mark.evaluate(
            (el) => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth,
          ),
          "Allen & Ginter mark overflows its thumbnail",
        );
    }
    await facts.getByText(sport, { exact: true }).waitFor();
    const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
    const layout =
      count(data.packsPerBox, "pack") + " × " + count(data.cardsPerPack, "card");
    await facts.getByText(layout, { exact: true }).waitFor();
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
    await assertNoBaseHits(id);
    await assertSpecificTypes(id);
    await assertShareRip(id);
    for (const item of inspections.filter((i) => i.box === id)) {
      const tile = await ripFor(item);
      const name = `${id} #${item.number} ${item.player}`;
      assert.equal(
        await tile.locator(".pullMeta small").innerText(),
        `#${item.number} · ${item.type}`,
        name,
      );
      if (item.plain) {
        assert.equal(await tile.locator(".pullBadge").count(), 0, name);
        assert.doesNotMatch(await tile.innerText(), /HIT|CHASE/, name);
      }
      await assertNoVagueText(name);
      if (process.env.SHOTS)
        await tile.screenshot({
          path: `${process.env.SHOTS}/${item.number}-tile.png`,
        });
      await tile.click();
      await details.waitFor();
      assert((await details.innerText()).includes(item.type), name);
      await assertNoVagueText(`${name} details`);
      if (process.env.SHOTS)
        await page.screenshot({
          path: `${process.env.SHOTS}/${item.number}-details.png`,
        });
      await closeDialog();
    }
    if (id === "2026-topps-allen-ginter-baseball-hobby") {
      await link("Chase").click();
      await page.getByLabel("Chase by").selectOption("Parallel");
      await page.getByLabel("Target").selectOption("Rip Card");
      await assertNoVagueText(`${id} chase`);
      await link("Rip").click();
    }
    await fits();
    // The largest checklists used to overflow the quota within a few rips.
    if (id === treasures || id === dynasty) {
      for (let i = 0; i < 10; i++) {
        await btn("Rip box").click();
        await assertNoBaseHits(id);
      }
      if (id === treasures) {
        await page.locator(".pullGrid .pullTile").first().click();
        await details
          .getByText(/Pulled in Pack 1 · Limited comp data/)
          .waitFor();
        await closeDialog();
      }
    }
    await assertStorage(id);
  }
  console.log("localStorage characters per box", await storageSizes());

  // A refresh replays the session, including rips made before a price import.
  const pulled = () => page.locator(".stageNumbers").innerText();
  const tiles = () => page.locator(".pullGrid .pullMeta").allInnerTexts();
  const refresh = async () => {
    await page.reload({ waitUntil: "networkidle" });
    await page.locator(".ripCta:enabled").waitFor();
  };
  const treasuresData = JSON.parse(
    fs.readFileSync(`data/boxes/${treasures}.json`, "utf8"),
  );
  const treasuresIds = treasuresData.model.cards.map((c) => c.id);
  await openPicker();
  await pill("All").click();
  await selectProduct(treasures);
  await page.locator(".ripCta:enabled").waitFor();
  await btn("Settings").click();
  await page.getByRole("button", { name: /^Price data/ }).click();
  await page.getByLabel("Import CSV").setInputFiles({
    name: "prices.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "id,condition,currency,date,source,samples,provenance,price\n" +
        treasuresIds
          .slice(0, 100)
          .map((id) => id + ",raw,USD,2026-12-01,Mine,5,Receipt,7.00")
          .join("\n"),
    ),
  });
  await page.getByRole("button", { name: /^Price data · 100\// }).waitFor();
  await closeDialog();
  await btn("Rip box").click();
  await page.getByRole("tab", { name: "Session", exact: true }).click();
  const before = [await pulled(), await tiles()];
  await refresh();
  await page.getByRole("tab", { name: "Session", exact: true }).click();
  assert.deepEqual([await pulled(), await tiles()], before);
  await btn("Settings").click();
  await page.getByRole("button", { name: /^Price data · 100\// }).waitFor();
  await closeDialog();
  await assertStorage("refresh");
  // The ID list in the price dialog names every card, including parallels
  // that the app derives.
  await btn("Settings").click();
  await page.getByRole("button", { name: /^Price data/ }).click();
  const idList = decodeURIComponent(
    await page.locator('a[download$="-card-ids.csv"]').getAttribute("href"),
  );
  const allIds = idList
    .split("\n")
    .slice(1)
    .map((row) => row.split(",")[0]);
  await closeDialog();
  await closeDialog();

  // Saves from earlier versions held full price maps and could fill the quota.
  const { sku, version } = treasuresData.model;
  const old = await page.evaluate(
    ({ ids, sku, version }) => {
      localStorage.clear();
      const prices = Object.fromEntries(
        ids.map((id) => [
          id,
          {
            cents: 100,
            date: "2026-12-18",
            source: "SportsCardsPro",
            samples: 1,
            provenance: "Tier estimate by player and rarity",
          },
        ]),
      );
      const costs = {
        price: 5000,
        tax: 0,
        inbound: 0,
        fee: 1200,
        outbound: 75,
        supplies: 25,
        minimum: 200,
        bulk: null,
      };
      const opening = { seed: 7, unit: "box", at: 1, costs, snapshot: 0 };
      const key = "riponomics/" + sku + "/";
      localStorage.setItem(
        "riponomics/selected-box",
        "2025-topps-dynasty-baseball-hobby",
      );
      localStorage.setItem(
        key + version,
        JSON.stringify({
          session: { version, sku, shown: 10, snapshots: [{}], history: [opening] },
          prices,
          pack: costs,
          box: costs,
          motion: false,
          unit: "box",
        }),
      );
      // Fill what is left with a save of a model that no longer exists.
      let room = 6_000_000;
      for (; room > 0; room -= 50_000)
        try {
          localStorage.setItem(key + "0.0.1", '{"prices":{' + " ".repeat(room));
          break;
        } catch {}
      return Object.values(localStorage).reduce((n, v) => n + v.length, 0);
    },
    { ids: allIds, sku, version },
  );
  assert(old > 4_500_000, "Expected a full quota, got " + old);
  await refresh();
  await btn("Rip box").click();
  const recovered = await assertStorage("old saves");
  console.log("Recovered a full quota", old, "→", recovered);
  assert(!(`riponomics/${sku}/0.0.1` in recovered));
  await openPicker();
  await selectProduct(treasures);
  await page.locator(".pullGrid .pullTile").first().waitFor();
  assert.equal(await spend(), "$50.00");
  await assertStorage("old session");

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
