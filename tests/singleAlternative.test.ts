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

test("only live boxes have alternatives", () => {
  assert.equal(catalog.boxes.length, 15);
  assert.deepEqual(
    Object.keys(singleAlternatives).sort(),
    catalog.boxes.map((b) => b.id).sort(),
  );
  for (const id of [demoBox.id, "unknown", "constructor"])
    assert.equal(getSingleAlternative(id), null);
});

for (const box of catalog.boxes)
  test(box.id + " has a verified hit", () => {
    const s = getSingleAlternative(box.id);
    assert.ok(s);
    const source = catalog.get(s.sourceBoxId);
    assert.ok(catalog.boxes.includes(source));
    assert.equal(source.sport, box.sport);
    assert.equal(s.sameBox, box === source);
    assert.equal(s.sameBox, !box.id.includes("prizm-football"));
    const card = source.knownCards.find((c) => c.id === s.cardId);
    assert.ok(card);
    assert.ok(!source.genericCards && !isPlainBase(card));
    assert.notEqual(card.parallel, unresolved);
    assert.equal(card.player, s.player);
    assert.equal(defaultBoxPrices(source)[card.id].cents, s.priceCents);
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
