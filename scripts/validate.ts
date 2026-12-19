import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { product, real, hobby, knownCards } from "../src/model";
import { boxLayout, catalog, sportLabels, validateModel } from "../src/boxes";
import { engine, random } from "../src/engine";
import { artworkFor, artworkSrc } from "../src/artworkLookup";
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
assert.equal(knownCards.length, 5133);
assert.equal(hobby.packs, 20);
assert.equal(hobby.regular.length, 12);
assert.equal(real.financialProjections, false);
assert.equal(real.rates.length, 30);
for (const row of real.rates) {
  assert(row.oddsPage && row.checklistPage && row.checklist);
  assert(knownCards.some((c) => c.parallel === row.name));
}

// defineBox() already rejected malformed boxes while the catalog loaded. These
// checks cover the files around each box and agreement between its parts.
const today = new Date().toISOString().slice(0, 10);
const shared = ["catalog", "datasetBox", "index", "marketPrices", "ratedPool", "types"];
assert.deepEqual(
  readdirSync("src/boxes")
    .map((f) => f.replace(/\.ts$/, ""))
    .filter((f) => !shared.includes(f))
    .sort(),
  catalog.all.map((b) => b.id).sort(),
  "Every box file must be named after its ID and registered in src/boxes/index.ts",
);
for (const box of catalog.all) {
  const m = validateModel(box.model),
    plan = boxLayout(m),
    at = (text: string) => box.id + ": " + text;

  // Collation, pack rules and bonus packs
  const regular = plan.filter((p) => p.source.kind === "regular");
  assert.equal(regular.length, box.packsPerBox, at("packs"));
  assert(
    regular.every((p) => p.slots.length === box.cardsPerPack),
    at("pack size"),
  );
  for (const b of m.bonusPacks ?? []) {
    const opened = plan.filter((p) => p.source.bonusPackId === b.id);
    assert.equal(opened.length, b.includedInBox ? b.packsPerBox : 0);
    assert(opened.every((p) => p.slots.length === b.cardsPerPack));
  }
  const { open, chance } = engine(m),
    cards = open("box", random(1)).flat();
  assert(cards.every(Boolean), at("opening"));

  // Odds
  for (const { name } of box.odds.rates) {
    const p = chance((c) => c.parallel === name);
    assert(p > 0 && p <= 1, at("odds for " + name));
  }

  // Prices, sources and dates
  assert(box.reviewed <= today, at("reviewed is in the future"));
  if (box.marketPrice)
    assert(box.marketPrice.date <= today, at("marketPrice is in the future"));
  assert(box.startingPrices.box > 0, at("starting price"));
  if (box.priceTemplateUrl) {
    const file = "public" + box.priceTemplateUrl;
    assert(existsSync(file), at("missing " + file));
    importPrices(readFileSync(file, "utf8"), box.knownCards, today);
  }

  // Every card sample needs a matching catalog card and a served image.
  const byId = new Map(box.model.cards.map((c) => [c.id, c]));
  const samples = box.artwork.samples.filter((s) => s.id !== "box");
  for (const s of samples) {
    assert.equal(byId.get(s.id)?.player, s.player, at("artwork " + s.id));
    const file = "public" + artworkSrc(s, box.artwork.path);
    assert(existsSync(file), at("missing " + file));
  }
  const boxPhoto = box.artwork.samples.find((s) => s.id === "box");
  if (boxPhoto) {
    const file = "public" + artworkSrc(boxPhoto, box.artwork.path);
    assert(existsSync(file), at("missing box photo " + file));
  }

  // HARD GATE: Real boxes hold no generic slots, and every photo a card
  // resolves to must exist on disk. Cards without a photo use a placeholder.
  if (!box.demo) {
    assert.equal(box.genericCards, false, at("genericCards must be false"));
    const resolve = artworkFor(box);
    for (const card of box.model.cards) {
      assert(!/^Generic /i.test(card.player), at("generic card " + card.id));
      const art = resolve(card);
      if (art.kind === "svg") continue;
      const file = "public" + art.src;
      assert(existsSync(file), at("missing resolved photo file " + file));
    }
  }

  // HARD GATE: 100% base set coverage, counted by distinct card number.
  if (!box.demo && box.baseSetSize) {
    // Upper Deck numbers its Young Guns 201-250 as part of the base set.
    const youngGuns = box.id === "2026-27-upper-deck-series-1-hockey-hobby";
    const inBaseSet = ({ parallel, number }: (typeof m.cards)[number]) => {
      if (!youngGuns) return parallel === "Base";
      const n = Number(number);
      return (
        (parallel === "Base" && n >= 1 && n <= 200) ||
        (parallel === "Young Guns" && n >= 201 && n <= 250)
      );
    };
    const covered = new Set(m.cards.filter(inBaseSet).map((c) => c.number));
    assert.equal(
      covered.size,
      box.baseSetSize,
      at(`base set has ${covered.size} of ${box.baseSetSize} cards`),
    );
  }

  // HARD GATE: 0 unreachable cards. Only slots an opened box can really use
  // count, so packs left out of the box do not make a variant reachable.
  const g = m.guarantee;
  const usedSlots = new Set(g.count > 0 ? [g.slot] : []);
  for (const { source, slots, rules } of plan) {
    slots.forEach((slot, i) => {
      // A guarantee in every pack always replaces this position.
      const replaced =
        source.kind === "regular" && i === g.index && g.count === m.packs;
      if (!replaced) usedSlots.add(slot);
    });
    for (const rule of rules) usedSlots.add(rule.slot);
  }
  const reachable = new Set(
    [...usedSlots].flatMap((slot) =>
      Object.entries(m.slots[slot])
        .filter(([, weight]) => weight > 0)
        .map(([variant]) => variant),
    ),
  );
  const unreachable = m.cards.filter((c) => !reachable.has(c.parallel));
  assert.equal(
    unreachable.length,
    0,
    at(
      unreachable.length +
        " unreachable cards: " +
        [...new Set(unreachable.map((c) => c.parallel))].join(", "),
    ),
  );
  console.log(
    `${box.id}: ${sportLabels[box.sport]}, ${box.packsPerBox} × ${box.cardsPerPack}, ` +
      `${plan.length - regular.length} bonus packs opened, ` +
      `${box.knownCards.length} variants, ${box.odds.rates.length} rates, ` +
      `${samples.length} artwork samples, ${box.sources.length} sources.`,
  );
}
console.log(
  catalog.boxes.length,
  "boxes and",
  catalog.demos.length,
  "demo valid.",
);
