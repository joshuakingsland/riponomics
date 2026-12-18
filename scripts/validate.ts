import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  boxLayout,
  product,
  real,
  hobby,
  knownCards,
  validate,
} from "../src/model";
import { artworkSamples, artworkSrc } from "../src/artworkLookup";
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

// validate() rejects malformed bonus packs and slot rules. Also confirm that the
// box layout agrees with each configuration.
for (const m of [product, hobby]) {
  validate(m);
  const packs = boxLayout(m);
  const bonusPacks = m.bonusPacks ?? [];
  assert.equal(
    packs.filter((p) => p.source.kind === "regular").length,
    m.packs,
  );
  for (const b of bonusPacks) {
    const opened = packs.filter((p) => p.source.bonusPackId === b.id);
    assert.equal(opened.length, b.includedInBox ? b.packsPerBox : 0);
    assert(opened.every((p) => p.slots.length === b.cardsPerPack));
  }
  console.log(
    m.sku,
    bonusPacks.length,
    "configured bonus pack types,",
    (m.rules?.length ?? 0) +
      bonusPacks.reduce((n, b) => n + (b.rules?.length ?? 0), 0),
    "slot replacement rules.",
  );
}

// Every card sample needs a matching catalog card and a served image.
const cardIds = new Map(knownCards.map((c) => [c.id, c]));
const cardSamples = artworkSamples.filter((s) => s.id.startsWith("S126-"));
for (const s of cardSamples) {
  assert.equal(cardIds.get(s.id)?.player, s.player, "Artwork subject " + s.id);
  assert(
    existsSync("public" + artworkSrc(s)),
    "Copy " + s.id + "." + s.ext + " from .private-art to public/card-art",
  );
}
console.log(cardSamples.length, "card artwork samples available.");
