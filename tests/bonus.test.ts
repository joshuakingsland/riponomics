import { catalog } from "../src/boxes";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaultCosts, importPrices, type Prices } from "../src/pricing";
import { hobby, knownCards, product, validate, type Card } from "../src/model";
import { opener } from "../src/engine";
import {
  bonusStats,
  bonusText,
  bonusVariants,
  hobbyBatch,
  runBatch,
} from "../src/stats";
import {
  add,
  empty,
  purchase,
  restore,
  serialize,
  totals,
} from "../src/session";
import {
  BonusBreakdown,
  OpeningResult,
  resultText,
  Score,
} from "../src/Results";

// Invented bonus pack. Counts and odds do not describe a real product.
const extra = (parallel: string, n: number): Card => ({
  ...product.cards[0],
  id: "PL26-" + parallel + n,
  parallel,
});
const withSilver = validate({
  ...product,
  slots: { ...product.slots, Chrome: { Chrome: 0.75, Base: 0.25 } },
  cards: [...product.cards, extra("Chrome", 1), extra("Chrome", 2)],
  bonusPacks: [
    {
      id: "silver",
      name: "Synthetic Silver Pack",
      packsPerBox: 2,
      cardsPerPack: 4,
      slots: ["Chrome", "Chrome", "Chrome", "Chrome"],
      includedInBox: true,
    },
  ],
});
const prices = importPrices(
  readFileSync("public/prices.csv", "utf8"),
  product.cards,
  "2026-12-18",
);
const card = (parallel: string, id = parallel) => ({
  ...extra(parallel, 0),
  id,
});

test("bonus stats count only bonus packs, and only non-base cards as hits", () => {
  const quotes: Prices = {
    Chrome: {
      cents: 250,
      date: "2026-12-18",
      source: "Test",
      samples: 0,
      provenance: "Invented",
    },
  };
  const regular = { kind: "regular", label: "Pack 1" } as const;
  const bonus = { kind: "bonus", label: "Silver", bonusPackId: "s" } as const;
  const stats = bonusStats([
    {
      packs: [
        [card("Gold"), card("Chrome")],
        [card("Base"), card("Chrome"), card("Chrome"), card("Auto")],
      ],
      sources: [regular, bonus],
      prices: quotes,
    },
    { packs: [[card("Base")]], sources: [bonus], prices: {} },
    { packs: [[card("Gold")]], sources: [regular], prices: quotes },
  ]);
  assert.deepEqual(stats, {
    openings: 3,
    withHit: 1,
    packs: 2,
    cards: 5,
    hits: 3,
    priced: 2,
    gross: 500,
    variants: { Chrome: 2, Auto: 1 },
  });
  assert.deepEqual(bonusVariants(stats), [
    ["Chrome", 2],
    ["Auto", 1],
  ]);
  assert.equal(
    bonusText(stats),
    "2 bonus packs · 5 cards · 3 hits: 2 Chrome, 1 Auto",
  );
  assert.equal(bonusText(bonusStats([])), "");
});
test("session totals include bonus packs and survive a restore", () => {
  const box = purchase("box", defaultCosts, prices, 12);
  const pack = purchase("pack", defaultCosts, prices, 13);
  const done = { ...add(empty, pack), shown: pack.result.count };
  const session = add(done, box);
  const { bonus } = totals(session.history);
  assert.equal(bonus.openings, 2);
  assert.equal(bonus.packs, 1);
  assert.equal(bonus.hits, 2);
  assert.deepEqual(bonus.variants, { Spotlight: 2 });
  assert.deepEqual(totals(restore(serialize(session)).history).bonus, bonus);
  assert.match(resultText(box), /1 bonus pack · 2 cards · 2 hits: 2 Spotlight/);
  assert.doesNotMatch(resultText(pack), /bonus pack/);
});
test("batches report the same bonus results as replaying each box", () => {
  const job = { prices, costs: defaultCosts, seed: 4, n: 1000 } as const;
  const open = opener(withSilver, prices, defaultCosts, 4);
  const expected = bonusStats(
    Array.from({ length: 1000 }, () => ({ ...open("box"), prices })),
  );
  assert.equal(expected.packs, 3000);
  assert.equal(expected.cards, 10000);
  assert.deepEqual(runBatch(job, undefined, withSilver).bonus, expected);

  // The Hobby batch has no prices, so only the value fields differ.
  const pulls = hobbyBatch(job, undefined, withSilver);
  assert.deepEqual(pulls.bonus, { ...expected, priced: 0, gross: 0 });
  assert.equal(hobbyBatch(job).bonus.packs, 0);
});
test("result views show bonus packs only when there are some", () => {
  const noop = () => {};
  const opening = (o: ReturnType<typeof purchase>) =>
    renderToStaticMarkup(
      createElement(OpeningResult, { opening: o, share: noop }),
    );
  const box = purchase("box", defaultCosts, prices, 12);
  assert.match(opening(box), /Full box · 6 packs \+ 1 bonus/);
  assert.match(opening(box), /class="bonusBreakdown"/);
  assert.match(opening(box), /class="bonusHeader"/);
  for (const o of [
    purchase("pack", defaultCosts, prices, 12),
    purchase("box", defaultCosts, {}, 12, hobby),
  ])
    assert.doesNotMatch(opening(o), /bonus/i);

  const score = (model: typeof product, history: (typeof box)[]) =>
    renderToStaticMarkup(createElement(Score, { model, history, reset: noop }));
  assert.match(score(product, []), /None opened yet\. Each box includes 1\./);
  assert.match(score(product, [box]), /1 bonus pack · 2 cards · 2 hits/);
  assert.doesNotMatch(score(hobby, []), /bonus/i);

  const stats = bonusStats([box, box]);
  const average = renderToStaticMarkup(
    createElement(BonusBreakdown, { stats, box: catalog.bySku(product.sku), perBox: true }),
  );
  assert.match(average, /Average per box/);
  assert.match(average, /<dt>Hits<\/dt><dd>2\.00<\/dd>/);
  assert.match(average, /100\.00%/);
});
test("the Topps price template imports against the Hobby catalog", () => {
  const csv = readFileSync("public/topps-prices-template.csv", "utf8");
  assert(Object.keys(importPrices(csv, knownCards, "2099-01-01")).length > 0);
});
