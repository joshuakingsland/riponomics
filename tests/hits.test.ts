import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { catalog } from "../src/boxes";
import type { Card } from "../src/model";
import { defaultCosts, type Prices } from "../src/pricing";
import { OpeningResult, isPlainBase, pullTier, resultText } from "../src/Results";
import { purchase } from "../src/session";

const dynasty = catalog.get("2025-topps-dynasty-baseball-hobby");
const flat = (cards: readonly Card[], cents: number): Prices =>
  Object.fromEntries(
    cards.map((c) => [
      c.id,
      { cents, date: "2026-12-18", source: "T", samples: 1, provenance: "T" },
    ]),
  );

test("plain base cards never get a HIT or CHASE badge, at any price", () => {
  for (const box of catalog.boxes) {
    const base = box.knownCards.filter((c) => c.parallel === "Base");
    assert(base.length > 0, box.id);
    for (const card of base) {
      // Every Dynasty card is an encased autographed patch.
      assert.equal(isPlainBase(card), box !== dynasty, card.id);
      for (const [cents, tier] of [
        [1050, null],
        [2500, null],
        [95000, "hit"],
        [187500, "chase"],
      ] as const)
        assert.equal(
          pullTier({ card, cents }, box),
          box === dynasty ? tier : null,
          card.id,
        );
    }
    for (const card of box.knownCards)
      if (card.parallel !== "Base") assert(!isPlainBase(card), card.id);
  }
});
test("Allen & Ginter badges depend only on value for non-base cards", () => {
  const box = catalog.get("2026-topps-allen-ginter-baseball-hobby");
  for (const card of box.knownCards.filter((c) => c.parallel !== "Base")) {
    assert.equal(pullTier({ card, cents: 1899 }, box), null);
    assert.equal(pullTier({ card, cents: 1900 }, box), "hit");
    assert.equal(pullTier({ card, cents: 6499 }, box), "hit");
    assert.equal(pullTier({ card, cents: 6500 }, box), "chase");
  }
});
test("opening views count Dynasty base versions as hits but not plain base", () => {
  const count = (id: string, seed: number) => {
    const box = catalog.get(id);
    const prices = flat(box.knownCards, 1050);
    const o = purchase("box", defaultCosts, prices, seed, box.model);
    const html = renderToStaticMarkup(
      createElement(OpeningResult, { opening: o, share: () => {} }),
    );
    const cards = o.packs.flat();
    return {
      o,
      cards,
      hits: Number(/Hits &amp; Parallels \((\d+)\)/.exec(html)![1]),
    };
  };
  const ginter = count("2026-topps-allen-ginter-baseball-hobby", 5);
  assert.equal(
    ginter.hits,
    ginter.cards.filter((c) => c.parallel !== "Base").length,
  );
  let seed = 0;
  let found = count(dynasty.id, seed);
  while (found.cards[0].parallel !== "Base") found = count(dynasty.id, ++seed);
  assert.equal(found.hits, 1);
  assert.doesNotMatch(resultText(found.o), /All base cards/);
});
