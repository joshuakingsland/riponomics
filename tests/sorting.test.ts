import assert from "node:assert/strict";
import test from "node:test";
import { catalog, defaultBoxPrices } from "../src/boxes";
import { purchase } from "../src/session";
import { defaultCosts } from "../src/pricing";
import { sortOpeningCards } from "../src/Results";

test("all 16 real hobby boxes have real-world default market prices", () => {
  assert.equal(catalog.boxes.length, 16);
  for (const box of catalog.boxes) {
    const prices = defaultBoxPrices(box);
    const count = Object.keys(prices).length;
    assert.equal(
      count,
      box.knownCards.length,
      box.id + " should price every known card variant",
    );
    for (const [id, q] of Object.entries(prices)) {
      assert.notEqual(q.source, "TEMPLATE", id + " must not be TEMPLATE");
      assert.ok(q.cents > 0, id + " must have positive market value");
      assert.ok(q.samples > 0, id + " must have positive sample count");
    }
  }
});

test("box rip cards are sorted highest-to-lowest by market value", () => {
  for (const box of catalog.boxes) {
    const prices = defaultBoxPrices(box);
    const costs = { ...defaultCosts, price: box.startingPrices.box };
    const opening = purchase("box", costs, prices, 42, box.model);
    const ranked = sortOpeningCards(opening, box);

    assert.equal(ranked.length, opening.result.count);
    for (let i = 1; i < ranked.length; i++) {
      assert.ok(
        ranked[i - 1].cents >= ranked[i].cents,
        `${box.id}: index ${i - 1} (${ranked[i - 1].cents}) should be >= index ${i} (${ranked[i].cents})`,
      );
    }
    // Highest-value card must be first and match opening.result.highest
    assert.equal(ranked[0].cents, opening.result.highest);
  }
});

test("unpriced cards sort after priced cards with deterministic tie-breaking", () => {
  const box = catalog.get("2025-panini-prizm-football-hobby");
  const full = defaultBoxPrices(box);
  // Remove base card price to verify unpriced cards sink to the bottom
  const partial = { ...full };
  for (const c of box.knownCards) if (c.parallel === "Base") delete partial[c.id];
  const costs = { ...defaultCosts, price: box.startingPrices.box };
  const opening = purchase("box", costs, partial, 7, box.model);

  const run1 = sortOpeningCards(opening, box);
  const run2 = sortOpeningCards(opening, box);

  assert.deepEqual(
    run1.map((r) => [r.card.id, r.packIndex, r.cardIndex, r.cents]),
    run2.map((r) => [r.card.id, r.packIndex, r.cardIndex, r.cents]),
  );

  let seenUnpriced = false;
  for (const r of run1) {
    if (r.cents === -1) seenUnpriced = true;
    else assert.equal(seenUnpriced, false, "Priced card appeared after unpriced card");
  }
  assert.equal(seenUnpriced, true, "Should have unpriced base cards at the end");
});
