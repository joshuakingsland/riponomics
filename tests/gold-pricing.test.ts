import test from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../src/boxes";
import { defaultBoxPrices } from "../src/boxes/marketPrices";
import { priceSourceLabel } from "../src/pricing";
import snapshot from "../data/series1-sportscardspro.json";

const box = catalog.get("2026-topps-series-1-baseball-hobby");
const prices = defaultBoxPrices(box);
const raw: Record<string, number> = snapshot.cents;

test("Gold /2026 uses individual ungraded comps, separate from other finishes and combos", () => {
  const ohtani = prices["S126-Gold-200"];
  assert.equal(ohtani.cents, 3500);
  assert.equal(priceSourceLabel(ohtani), "SportsCardsPro");
  assert.equal(ohtani.date, "2026-12-19");
  for (const number of [71, 93])
    assert(ohtani.cents > prices[`S126-Gold-${number}`].cents);
  assert.equal(prices["S126-Gold-71"].cents, 200);
  assert.equal(prices["S126-Gold-93"].cents, 109);
  assert.equal(prices["S126-Gold-100"].cents, 850);
  assert.equal(prices["S126-Gold-1"].cents, 1624);
  assert.equal(prices["S126-Gold-38"].cents, 410);
  assert.equal(prices["S126-Gold-Rainbow-Foil-200"].cents, 37500);
  assert.equal(prices["S126-Base-93"].cents, 15);
});

test("Series 1 quotes distinguish observed prices from modeled tiers", () => {
  const groups = new Map<string, number[]>();
  const observed = new Set<string>();
  let modeled = 0;
  for (const { id, parallel } of box.knownCards) {
    const quote = prices[id];
    assert(quote.cents > 0, id);
    if (raw[id]) {
      observed.add(parallel);
      assert.equal(priceSourceLabel(quote), "SportsCardsPro", id);
      if (parallel !== "Base") assert.equal(quote.cents, raw[id], id);
    } else {
      modeled++;
      assert.match(quote.provenance, /estimate/i);
      assert.equal(priceSourceLabel(quote), "Modeled estimate", id);
    }
    const values = groups.get(parallel) ?? [];
    values.push(quote.cents);
    groups.set(parallel, values);
  }
  assert(modeled > 0);
  for (const parallel of observed) {
    const values = groups.get(parallel)!;
    const counts = new Map<number, number>();
    for (const price of values) counts.set(price, (counts.get(price) ?? 0) + 1);
    assert(Math.max(...counts.values()) <= values.length * 0.95, parallel);
  }
});

test("missing Red Rainbow quotes scale by checklist number", () => {
  const star = prices["S126-Red-Rainbow-Foil-200"];
  const common = prices["S126-Red-Rainbow-Foil-93"];
  assert.equal(priceSourceLabel(star), "Modeled estimate");
  assert.equal(priceSourceLabel(common), "Modeled estimate");
  assert(star.cents > common.cents);
});
