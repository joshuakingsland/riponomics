import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { badgeThresholds, isPlainBase, pullTier } from "../src/badges";
import { boxLayout, catalog, defaultBoxPrices } from "../src/boxes";
import { boxPhotoSrc } from "../src/Artwork";
import { engine, opener, random } from "../src/engine";
import { defaultCosts } from "../src/pricing";

const id = "2026-topps-stadium-club-football-hobby";
const box = catalog.get(id);
const prices = defaultBoxPrices(box);

test("Stadium Club Football is in the catalog with its reviewed facts", () => {
  assert.equal(box.id, id);
  assert.equal(box.sport, "football");
  assert.equal(box.packsPerBox, 16);
  assert.equal(box.cardsPerPack, 8);
  assert.equal(box.marketPrice?.amount, 179.99);
  const data = JSON.parse(readFileSync(`data/boxes/${id}.json`, "utf8"));
  assert.equal(data.releaseDate, "2026-12-23");
});

test("the box photo is a valid WebP and is the image the app shows", () => {
  const src = `/card-art/${id}/box.webp`;
  const bytes = readFileSync("public" + src);
  assert.equal(bytes.toString("latin1", 0, 4), "RIFF");
  assert.equal(bytes.toString("latin1", 8, 12), "WEBP");
  // The RIFF header stores the file size less its own first eight bytes.
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
  assert.equal(boxPhotoSrc(box), src);
});

test("every modeled card can be pulled", () => {
  const { slots, guarantee: g, packs } = box.model;
  const used = new Set(g.count > 0 ? [g.slot] : []);
  for (const pack of boxLayout(box.model)) {
    pack.slots.forEach((slot, i) => {
      // A guarantee in every pack always replaces this position.
      const replaced =
        pack.source.kind === "regular" && i === g.index && g.count === packs;
      if (!replaced) used.add(slot);
    });
    for (const rule of pack.rules) used.add(rule.slot);
  }
  const reachable = new Set(
    [...used].flatMap((slot) =>
      Object.keys(slots[slot]).filter((variant) => slots[slot][variant] > 0),
    ),
  );
  const unreachable = box.model.cards.filter((c) => !reachable.has(c.parallel));
  assert.deepEqual(unreachable.map((c) => c.id), []);
});

test("plain base cards cost at most $3 and never earn a badge", () => {
  const base = box.model.cards.filter((c) => c.parallel === "Base");
  assert(base.length > 0);
  const { hit, chase } = badgeThresholds(box);
  for (const card of base) {
    assert(isPlainBase(card), card.id);
    const cents = prices[card.id]?.cents;
    assert(cents > 0 && cents <= 300, `${card.id} is ${cents} cents`);
    for (const value of [cents, hit, chase, 99_999_999])
      assert.equal(pullTier({ card, cents: value }, box), null, card.id);
  }
});

test("every box holds exactly one guaranteed autograph", () => {
  const { guarantee, slots } = box.model;
  assert.equal(guarantee.slot, "Autograph");
  assert.equal(guarantee.count, 1);
  assert.deepEqual(
    box.odds.guarantees
      ?.filter((g) => g.slot === "Autograph")
      .map((g) => [g.count, g.basis]),
    [[1, "box"]],
  );
  const { open } = engine(box.model);
  for (let seed = 1; seed <= 200; seed++) {
    const cards = open("box", random(seed)).flat();
    assert.equal(cards.length, 128, `seed ${seed}`);
    const autographs = cards.filter((c) =>
      Object.hasOwn(slots.Autograph, c.parallel),
    );
    assert.equal(autographs.length, 1, `seed ${seed}`);
  }
});

test("1,000 simulated boxes lose money on average after fees", () => {
  const price = Math.round(box.marketPrice!.amount * 100);
  const open = opener(box.model, prices, { ...defaultCosts, price }, 12345);
  const runs = 1000;
  let gross = 0,
    net = 0,
    wins = 0;
  for (let i = 0; i < runs; i++) {
    const { result } = open("box");
    gross += result.gross;
    net += result.net;
    if (result.net > price) wins++;
  }
  assert(gross > 0, "no card has a value");
  assert(gross / runs > price, "modeled gross exceeds the launch price");
  assert(net / runs < price, `mean net ${net / runs} reaches cost`);
  assert(wins / runs <= 0.35, `win rate ${wins / runs} exceeds 35%`);
});
