import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { product, real, hobby, knownCards } from "../src/model";
import base from "../data/topps-base.json";
import { importPrices } from "../src/pricing";
const prices = importPrices(
  readFileSync("public/prices.csv", "utf8"),
  product.cards,
  "2026-12-18",
);
assert.equal(Object.keys(prices).length, product.cards.length);
assert.deepEqual(
  Object.keys(base),
  Array.from({ length: 350 }, (_, i) => String(i + 1)),
);
assert.equal(real.enabled, true);
for (const s of real.sources) {
  assert.equal(new URL(s.url).protocol, "https:");
  assert(s.location && s.denominator && s.fact && s.id);
}
console.log(
  product.sku,
  product.version,
  product.cards.length,
  "variants priced. Topps",
  real.sku,
  "partial Hobby model, 350 base numbers.",
);
assert.equal(knownCards.length, 5252);
assert.equal(hobby.packs, 20);
assert.equal(hobby.regular.length, 12);
assert.equal(real.financialProjections, false);
assert.equal(real.rates.length, 30);
for (const row of real.rates) {
  assert(row.oddsPage && row.checklistPage && row.checklist);
  assert(knownCards.some((c) => c.parallel === row.name));
}
