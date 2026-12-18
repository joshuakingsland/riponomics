import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { catalog, defaultBoxPrices } from "../src/boxes";
import { opener } from "../src/engine";
import { defaultCosts } from "../src/pricing";

for (const box of catalog.boxes) {
  if (box.demo) continue;
  test(`${box.id} default values and simulated returns`, () => {
    const prices = defaultBoxPrices(box);
    if (box.id !== "2026-topps-series-1-baseball-hobby") {
      const csv = readFileSync(`public/price-templates/${box.id}.csv`, "utf8");
      for (const row of csv.trim().split(/\r?\n/).slice(1)) {
        const [id, , , , , samples, method, usd] = row.split(",");
        assert.equal(prices[id].cents, Math.round(Number(usd) * 100));
        assert.equal(prices[id].provenance, method);
        assert.doesNotMatch(method, /mixed slot|checklist mix|5% weight/i);
        assert.equal(prices[id].samples, Number(samples));
      }
    }
    const price = Math.round(box.marketPrice!.amount * 100);
    const open = opener(box.model, prices, { ...defaultCosts, price }, 12345);
    const runs = 1000;
    let gross = 0, net = 0, wins = 0;
    for (let i = 0; i < runs; i++) {
      const { result } = open("box");
      gross += result.gross;
      net += result.net;
      if (result.net > price) wins++;
    }
    assert.ok(gross / runs < price, "mean gross reaches cost");
    assert.ok(net / runs < price, "nonnegative net ROI");
    assert.ok(wins / runs <= 0.35, "net win rate exceeds 35%");
    if (box.id.includes("allen-ginter")) {
      assert.ok(wins / runs >= 0.03, "too few profitable Ginter boxes");
      const bonds = box.model.cards.find((card) => card.number === "AGLC-BB")!;
      assert.equal(prices[bonds.id].cents, 62500);
    }
  });
}

test("hobby hit pools preserve the reviewed subset counts", () => {
  const mixes = {
    "series-2": { "91B2": 33, "91R2": 49 },
    "chrome-update": { AC: 9, RA: 4, CRDA: 11, CHRU: 1, "91CUA": 1 },
    "bowman-chrome": { CPA: 100, CRA: 3, JCAR: 1 },
    "allen-ginter": { FSRA: 61, FSRB: 31, FMR: 30, MA: 60, RIP: 28, AGLC: 4 },
  };
  for (const [product, expected] of Object.entries(mixes)) {
    const box = catalog.boxes.find((entry) => entry.id.includes(product))!;
    const counts: Record<string, number> = {};
    for (const card of box.model.cards) {
      if (!card.parallel.startsWith("Autograph")) continue;
      const prefix = card.number.split("-")[0];
      counts[prefix] = (counts[prefix] ?? 0) + 1;
      if (product === "chrome-update")
        assert.doesNotMatch(card.number, /^AC-(BF|SB|RWS|TMR|RWA|JE|CSE|CB|DDT|MP|CF|TSG|GC)$/);
      if (card.number === "CPA-JS") assert.equal(card.player, "Jaider Suarez");
      if (card.number === "CPA-WA") assert.equal(card.player, "Wandy Asigen");
    }
    assert.deepEqual(counts, expected, product);
  }
});
