import test from "node:test";
import assert from "node:assert/strict";
import { catalog, demoBox, defaultBoxPrices, unresolved } from "../src/boxes";
import { isPlainBase } from "../src/badges";
import {
  singleAlternatives,
  getSingleAlternative,
  formatBeatsBoxes,
  buildEbaySearchUrl,
} from "../src/singleAlternative";

const stadiumId = "2026-topps-stadium-club-football-hobby";
const verifiedBoxes = catalog.boxes.filter((box) => box.id !== stadiumId);

test("Stadium Club has no verified single alternative yet", () => {
  assert.equal(getSingleAlternative(stadiumId), null);
  assert.equal(catalog.boxes.length, 20);
  assert.deepEqual(
    Object.keys(singleAlternatives).sort(),
    verifiedBoxes.map((b) => b.id).sort(),
  );
  for (const id of [demoBox.id, "unknown", "constructor"])
    assert.equal(getSingleAlternative(id), null);
});

const fallbackSources = new Map([
  [
    "2026-topps-update-baseball-hobby-jumbo",
    "2026-topps-series-2-baseball-hobby",
  ],
  [
    "2025-panini-prizm-football-hobby",
    "2025-panini-national-treasures-football-hobby",
  ],
  ["2025-bowman-draft-baseball-hobby", "2026-bowman-chrome-baseball-hobby"],
]);
const verifiedPrices = new Map([
  ["2025-panini-prizm-football-hobby", 73888],
  ["2025-panini-national-treasures-football-hobby", 260000],
]);
test("2026-topps-series-1-baseball-hobby keeps Aaron Judge Home Field", () => {
  const pick = singleAlternatives["2026-topps-series-1-baseball-hobby"];
  assert.equal(pick.cardId, "S126-Home-Field-HA-3");
  assert.equal(pick.player, "Aaron Judge");
  assert.equal(pick.variant, "Home Field");
  assert.equal(pick.priceCents, 23148);
});
test("2026-topps-allen-ginter-baseball-hobby keeps JJ Wetherholt Rip Card", () => {
  const pick = singleAlternatives["2026-topps-allen-ginter-baseball-hobby"];
  assert.equal(
    pick.cardId,
    "2026-topps-allen-ginter-baseball-hobby-Autograph-relic-rip-or-printing-plate-RIP-139",
  );
  assert.equal(pick.player, "JJ Wetherholt");
  assert.equal(pick.variant, "Rip Card");
  assert.equal(pick.priceCents, 19000);
});
test("2025-topps-dynasty-baseball-hobby keeps Aaron Judge Dynasty Sponsor Patch Autograph /5", () => {
  const pick = singleAlternatives["2025-topps-dynasty-baseball-hobby"];
  assert.equal(
    pick.cardId,
    "2025-topps-dynasty-baseball-hobby-Dynasty-Sponsor-Patch-Autograph-Cards-DASP-AJ",
  );
  assert.equal(pick.player, "Aaron Judge");
  assert.equal(pick.variant, "Dynasty Sponsor Patch Autograph /5");
  assert.equal(pick.priceCents, 304407);
});

for (const box of verifiedBoxes)
  test(box.id + " has a verified hit", () => {
    const s = getSingleAlternative(box.id);
    assert.ok(s);
    const source = catalog.get(s.sourceBoxId);
    assert.ok(catalog.boxes.includes(source));
    assert.equal(source.sport, box.sport);
    assert.equal(s.sameBox, box === source);
    assert.equal(source.id, fallbackSources.get(box.id) ?? box.id);
    const card = source.knownCards.find((c) => c.id === s.cardId);
    assert.ok(card);
    assert.ok(!source.genericCards && !isPlainBase(card));
    assert.notEqual(card.parallel, unresolved);
    assert.equal(card.player, s.player);
    assert.equal(
      s.priceCents,
      verifiedPrices.get(box.id) ?? defaultBoxPrices(source)[card.id].cents,
    );
    assert.ok(
      s.priceCents >= 0.6 * box.startingPrices.box &&
        s.priceCents <= 1.5 * box.startingPrices.box,
    );
    assert.ok(s.ebayQuery.includes(String(source.year)));
    for (const player of s.player.split(" / "))
      assert.ok(s.ebayQuery.includes(player));
    assert.ok(!s.ebayQuery.includes(s.cardId));
    assert.ok(s.beatsBoxPct > 0 && s.beatsBoxPct < 100);
    assert.equal(s.sampleSize, 10000);
  });

test("percentiles never claim 100%", () => {
  assert.equal(formatBeatsBoxes(98.7), "better than 98.7% of boxes");
  for (const pct of [99, 99.99, 100, 101])
    assert.equal(formatBeatsBoxes(pct), "better than 99%+ of boxes");
});

test("Buy It Now query encoding and optional campaign attribution", () => {
  const key = "NEXT_PUBLIC_EBAY_CAMPAIGN_ID";
  const previous = process.env[key];
  const query = "Allen & Ginter #1 + /50";
  const base = { _nkw: query, LH_BIN: "1" };
  function params(id?: string) {
    const url = new URL(buildEbaySearchUrl(query, id));
    assert.equal(url.origin + url.pathname, "https://www.ebay.com/sch/i.html");
    return Object.fromEntries(url.searchParams);
  }
  try {
    delete process.env[key];
    assert.deepEqual(params(), base);
    process.env[key] = " 123 ";
    const epn = {
      ...base,
      mkevt: "1",
      mkcid: "1",
      mkrid: "711-53200-19255-0",
      toolid: "10001",
    };
    assert.deepEqual(params(), { ...epn, campid: "123" });
    assert.deepEqual(params(" 456 "), { ...epn, campid: "456" });
    assert.deepEqual(params("  "), base);
  } finally {
    if (previous === undefined) delete process.env[key];
    else process.env[key] = previous;
  }
});
