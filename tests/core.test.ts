import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chase, engine, opener, random } from "../src/engine";
import { product as m, validate } from "../src/model";
import {
  defaultCosts as costs,
  flags,
  priceCards,
  importPrices,
  settings,
  cents,
} from "../src/pricing";
import {
  purchase,
  serialize,
  restore,
  reveal,
  add,
  empty,
  totals,
} from "../src/session";
import { runBatch, summarize } from "../src/stats";
const file = readFileSync("public/prices.csv", "utf8");
const prices = importPrices(file, m.cards, "2026-12-18");
const model = engine(m);
test("replay ordered pulls, totals and entire batch stream", () => {
  const first = opener(m, prices, costs, 92);
  const replay = opener(m, prices, costs, 92);
  const samples = Array.from({ length: 1000 }, () => {
    const box = first("box");
    assert.deepEqual(box, replay("box"));
    return box.result.net;
  });
  const { bonus, ...batch } = runBatch({ prices, costs, n: 1000, seed: 92 });
  assert.equal(bonus.openings, 1000);
  assert.deepEqual(batch, summarize(samples, costs.price, true));
});
test("one exclusive slot, fixed replacement and bonus, average is not guaranteed", () => {
  const rng = random(881);
  let silver = 0,
    ruby = 0,
    none = false,
    multiple = false;
  for (let i = 0; i < 10000; i++) {
    const packs = model.open("box", rng);
    assert.deepEqual(
      packs.map((p) => p.length),
      [8, 8, 8, 8, 8, 8, 2],
    );
    assert(packs[6].every((c) => c.parallel === "Spotlight"));
    const foils = packs.slice(0, 6).map((p) => {
      assert(p.slice(0, 7).every((c) => c.parallel === "Base"));
      return p[7].parallel;
    });
    assert.equal(foils.filter((x) => x === "Autograph").length, 1);
    const hits = foils.filter((x) => x === "Ruby").length;
    ruby += hits;
    silver += foils.filter((x) => x === "Silver").length;
    if (!hits) none = true;
    if (hits > 1) multiple = true;
  }
  assert(none && multiple);
  // Five standard deviations for 50,000 independent foil positions.
  for (const [k, p] of [
    [ruby, 0.02],
    [silver, 0.8],
  ])
    assert(Math.abs(k - 50000 * p) < 5 * Math.sqrt(50000 * p * (1 - p)));
  console.log("Ruby and Silver counts out of 50,000:", ruby, silver);
});
test("exact chase without independent regular packs", () => {
  assert.equal(
    model.chance(() => false),
    0,
  );
  assert.equal(
    model.chance((c) => c.parallel === "Autograph"),
    1,
  );
  assert(
    Math.abs(model.chance((c) => c.parallel === "Ruby") - (1 - 0.98 ** 5)) <
      1e-12,
  );
  assert.equal(chase(0.1, 2, 500).probability, 0.19);
  assert.equal(chase(0.1, 2, 500).expected, 5000);
  assert.equal(chase(0, 1, 500).expected, null);
  assert.equal(chase(1, 1, 0).expected, 0);
});
test("purchase and selling economics, duplicate cards, bulk, fee rounding and zero cost", () => {
  const card = m.cards[0],
    p = structuredClone(prices);
  p[card.id].cents = 15000;
  const c = {
    ...costs,
    price: 10000,
    tax: 500,
    inbound: 500,
    fee: 1000,
    outbound: 400,
    supplies: 100,
  };
  const r = priceCards([card], p, c);
  assert.deepEqual([r.spend, r.net, r.profit], [11000, 13000, 2000]);
  assert.equal(r.roi, 20 / 110);
  assert.equal(priceCards([card, card], p, c).net, 26000);
  assert.equal(priceCards([card], p, { ...costs, price: 0 }).roi, null);
  p[card.id].cents = 5;
  assert.equal(priceCards([card], p, c).net, 0);
  assert.equal(priceCards([card], p, { ...c, bulk: 2 }).net, 2);
  assert.equal(
    priceCards([card], p, { ...c, minimum: 0, supplies: 0, outbound: 0 }).net,
    4,
  );
});
test("missing prices suppress projections, stale and thin flags", () => {
  const p = { ...prices };
  delete p[m.cards[0].id];
  const r = priceCards(m.cards.slice(0, 3), p, costs);
  assert.equal(r.missing, 1);
  assert.equal(r.profit, null);
  assert.equal(r.roi, null);
  assert.equal(runBatch({ prices: p, costs, n: 1000, seed: 9 }).rate, null);
  assert.deepEqual(
    flags(
      { ...prices[m.cards[1].id], date: "2024-01-01" },
      Date.parse("2025-01-01"),
    ),
    ["Stale", "Thin"],
  );
});
test("reject invalid CSV, seeds, money, slot rules and probabilities", () => {
  for (const bad of [
    file.replace("raw", "graded"),
    file.replace("USD", "CAD"),
    file.replace("PL26", "NONE"),
    file.replace("2026-12-18", "2026-02-30"),
    file.trim() + "\n" + file.split("\n")[1],
  ])
    assert.throws(() => importPrices(bad, m.cards, "2026-12-18"));
  for (const v of ["NaN", "-1", "1.001", "10e3", ""])
    assert.throws(() => cents(v));
  assert.throws(() => settings.parse({ ...costs, fee: 10001 }));
  assert.throws(() => chase(1.1, 1, 0));
  assert.throws(() => random(-1));
  for (const bad of [
    { regular: ["Oops"] },
    { source: "unknown" },
    { guarantee: { ...m.guarantee, count: 7 } },
    { cards: [...m.cards, m.cards[0]] },
    { slots: { ...m.slots, Base: { Base: 0.9 } } },
    { slots: { ...m.slots, Base: { Mystery: 1 } } },
  ])
    assert.throws(() => validate({ ...m, ...bad }));
});
test("resume, repeated reveal-all and batch never add a charge", () => {
  const o = purchase("box", costs, prices, 1);
  const session = add(empty, o);
  assert.equal(add(session, o), session);
  const resumed = reveal(
    restore(JSON.parse(JSON.stringify(serialize(session)))),
    50,
  );
  assert.deepEqual(reveal(resumed, 50), resumed);
  assert.deepEqual(resumed.history, session.history);
  runBatch({ costs, prices, n: 1000, seed: 2 });
  assert.equal(totals(resumed.history).spend, costs.price);
});
test("price revisions stay attached to previous sessions", () => {
  const revised = structuredClone(prices);
  for (const quote of Object.values(revised)) quote.cents = 1;
  let session = empty;
  for (const table of [prices, prices, revised]) {
    session = reveal(add(session, purchase("box", costs, table, 77)), 50);
  }
  const data = serialize(session);
  assert.equal(data.snapshots.length, 2);
  assert.deepEqual(restore(data), session);
  assert.throws(() => restore({ ...data, version: "replaced" }));
});
test("break-even includes ties and duplicate draws count separately", () => {
  const stats = summarize([-1, 0, 5, 10], 0, true);
  assert.equal(stats.rate?.p, 0.75);
  assert.equal(stats.median, 3);
  assert.equal(stats.p10, -1);
  assert.equal(stats.p90, 10);
  assert.equal(
    stats.bins.reduce((sum, n) => sum + n),
    4,
  );
});
