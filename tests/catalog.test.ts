import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  bonusPerBox,
  catalog,
  defaultBox,
  defineBox,
  demoBox,
  unresolved,
  type BoxDefinition,
} from "../src/boxes";
import { createCatalog } from "../src/boxes/catalog";
import { ratedPool } from "../src/boxes/ratedPool";
import { artworkCoverage, artworkFor } from "../src/artworkLookup";
import { BoxSelector } from "../src/BoxSelector";
import { Pack } from "../src/Artwork";
import { Chase } from "../src/Experiments";
import { PricesPanel } from "../src/Settings";
import { engine, opener, random } from "../src/engine";
import { hobby, product } from "../src/model";
import { defaultCosts, importPrices, type Prices } from "../src/pricing";
import { hobbyBatch, runBatch } from "../src/stats";

// Invented box. Names, odds and prices do not describe a real product.
const rates: BoxDefinition["odds"]["rates"] = [
  { name: "Blue", group: "Parallel", denominator: 4, serial: 99 },
  { name: "Signature", group: "Hit", denominator: 8, checklist: "SIGNED" },
];
const pool = ratedPool({
  setId: "FX26",
  baseSection: "BASE",
  checklist: {
    BASE: {
      1: ["Ada Example", "Testers"],
      2: ["Ben Sample / Cy Fixture", "Testers"],
      3: ["Cy Fixture", "Mocks"],
    },
    SIGNED: { "S-1": ["Ada Example", "Testers"] },
  },
  rates,
  packsPerBox: 4,
});
const fixture = (patch: Partial<BoxDefinition> = {}) =>
  defineBox({
    id: "2026-fixture-football",
    name: "2026 Fixture Football Hobby",
    year: 2026,
    brand: "Fixture",
    sport: "football",
    format: "Hobby Box",
    setId: "FX26",
    version: "0.1.0",
    marketPrice: {
      amount: 100,
      currency: "USD",
      url: "https://example.com/box",
      date: "2026-12-18",
    },
    packsPerBox: 4,
    cardsPerPack: 3,
    bonusPacks: [
      {
        id: "promo",
        name: "Promo Pack",
        packsPerBox: 2,
        cardsPerPack: 1,
        slots: ["Promo"],
        includedInBox: true,
      },
    ],
    packRules: {
      slots: ["Base", "Feature", "Base"],
      guarantee: { index: 2, count: 1, slot: "Hit" },
    },
    odds: { slots: { ...pool.slots, Promo: { Blue: 1 } }, rates },
    cardPool: pool.cardPool,
    artwork: {
      path: "/card-art/fixture/",
      samples: [
        {
          id: "FX26-Base-1",
          player: "Ada Example",
          ext: "webp",
          landscape: false,
        },
      ],
    },
    sources: [
      {
        id: "list",
        url: "https://example.com/list",
        location: "Checklist",
        fact: "Invented.",
      },
    ],
    reviewed: "2026-12-18",
    ...patch,
  });
const football = fixture();
const hockey = fixture({
  id: "2026-fixture-hockey",
  name: "2026 Fixture Hockey",
  sport: "hockey",
});
const many = createCatalog([defaultBox, hockey, football], [demoBox]);
const hash = (x: unknown) =>
  createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 20);
const noop = () => {};

test("the installed catalog has unique, self-consistent boxes", () => {
  assert.equal(new Set(catalog.all.map((b) => b.id)).size, catalog.all.length);
  for (const box of catalog.all) {
    assert(existsSync("src/boxes/" + box.id + ".ts"), box.id);
    assert.equal(catalog.get(box.id), box);
    assert.equal(catalog.bySku(box.model.sku), box);
    assert.equal(box.model.packs, box.packsPerBox);
    assert.equal(box.model.regular.length, box.cardsPerPack);
  }
  assert(catalog.boxes.every((b) => b.marketPrice && !b.demo));
  assert.deepEqual(catalog.demos, [demoBox]);
  assert(!catalog.boxes.includes(football));
});
test("the Topps Hobby box is the default and the fallback", () => {
  assert.equal(catalog.defaultBox.id, "2026-topps-series-1-baseball-hobby");
  assert.equal(catalog.resolve(null), defaultBox);
  assert.equal(catalog.resolve("removed-box"), defaultBox);
  // Choices saved before the catalog existed used the SKU.
  assert.equal(catalog.resolve("PL26-H6"), demoBox);
  assert.equal(catalog.resolve("pennant-league-demo"), demoBox);
  assert.throws(() => catalog.get("removed-box"));
  assert.throws(() => catalog.bySku("removed-sku"));
});
test("boxes are grouped by sport without counting demos", () => {
  assert.deepEqual(many.sports, ["baseball", "football", "hockey"]);
  assert.deepEqual(many.inSport("football"), [football]);
  assert.deepEqual(many.inSport("racing"), []);
  assert(!many.inSport("baseball").includes(demoBox));
  assert.deepEqual(createCatalog([football], [demoBox]).sports, ["football"]);
});
test("catalogs reject duplicates, missing boxes and misplaced demos", () => {
  assert.throws(() => createCatalog([]));
  assert.throws(() => createCatalog([football, football]), /Duplicate box ID/);
  assert.throws(
    () => createCatalog([football, fixture({ id: "other", sku: football.id })]),
    /Duplicate box SKU/,
  );
  assert.throws(() => createCatalog([demoBox]), /separately/);
  assert.throws(() => createCatalog([football], [hockey]), /separately/);
});
test("invalid box definitions are rejected with the box name", () => {
  const { sources, packRules, odds, artwork } = football;
  for (const [patch, message] of [
    [{ id: "Not A Slug" }, /Not A Slug/],
    [{ sport: "chess" as "hockey" }, /sport/],
    [{ marketPrice: undefined }, /marketPrice is required/],
    [{ marketPrice: { ...football.marketPrice!, amount: 1.999 } }, /decimals/],
    [{ marketPrice: { ...football.marketPrice!, url: "http://x.com" } }, /url/],
    [{ cardsPerPack: 4 }, /cardsPerPack/],
    [{ modelSource: "missing" }, /model source/],
    [{ sources: [...sources, ...sources] }, /Duplicate source/],
    [{ sources: [{ ...sources[0], url: undefined }] }, /needs a URL/],
    [{ packRules: { ...packRules, slots: ["Base", "Oops", "Base"] } }, /slot/],
    [
      { odds: { ...odds, slots: { ...odds.slots, Base: { Base: 0.9 } } } },
      /prob/,
    ],
    [{ odds: { ...odds, rates: [...rates, rates[0]] } }, /Duplicate rate/],
    [
      { odds: { ...odds, rates: [{ ...rates[0], name: "Pink" }] } },
      /without cards/,
    ],
    [
      { artwork: { samples: [...artwork.samples, ...artwork.samples] } },
      /Duplicate artwork/,
    ],
    [{ featuredPlayer: "Nobody" }, /featuredPlayer/],
    [{ surprise: 1 } as Partial<BoxDefinition>, /surprise/],
  ] as [Partial<BoxDefinition>, RegExp][])
    assert.throws(() => fixture(patch), message);
});
test("ratedPool turns published rates into cards and slot odds", () => {
  const { cardPool, slots } = pool;
  assert.deepEqual(slots, {
    Base: { Base: 1 },
    Feature: { Blue: 0.25, Base: 0.75 },
    Hit: { Signature: 0.5, [unresolved]: 0.5 },
  });
  assert.equal(cardPool.length, 8);
  assert.equal(cardPool.find((c) => c.id === "FX26-Blue-1")?.serial, 99);
  const options = {
    setId: "FX26",
    baseSection: "BASE",
    checklist: { BASE: { 1: ["Ada Example", "Testers"] } },
    packsPerBox: 4,
  };
  const only = (group: "Insert" | "Hit", denominator: number) => [
    { name: "X", group, denominator },
  ];
  // Two hits per box and two feature positions halve each slot's share.
  const shared = { ...options, guaranteedHits: 2, featureSlots: 2 };
  assert.equal(
    ratedPool({ ...shared, rates: only("Hit", 4) }).slots.Hit.X,
    0.5,
  );
  assert.equal(
    ratedPool({ ...shared, rates: only("Insert", 1) }).slots.Feature.X,
    0.5,
  );
  assert.throws(() => ratedPool({ ...options, rates: only("Insert", 1) }));
  assert.throws(() => ratedPool({ ...options, rates: only("Hit", 3) }));
  assert.throws(() =>
    ratedPool({ ...options, guaranteedHits: 0, rates: only("Hit", 9) }),
  );
  // Rates that fill the hit slot exactly leave no unidentified card.
  const full = ratedPool({ ...options, rates: only("Hit", 4) });
  assert.deepEqual(full.slots.Hit, { X: 1 });
  assert(full.cardPool.every((c) => c.parallel !== unresolved));
});
test("a second box brings its own odds, artwork, prices and bonus packs", () => {
  assert.deepEqual(football.startingPrices, { box: 10000, pack: 2500 });
  assert.equal(football.model.sku, football.id);
  assert.equal(bonusPerBox(football.model), 2);
  const packs = engine(football.model).open("box", random(3));
  assert.deepEqual(
    packs.map((p) => p.length),
    [3, 3, 3, 3, 1, 1],
  );
  const job = { prices: {}, costs: defaultCosts, seed: 1, n: 1000 } as const;
  const { counts, bonus } = hobbyBatch(job, undefined, football.model);
  assert.deepEqual(Object.keys(counts), ["Blue", "Signature", unresolved]);
  assert.equal(counts.Blue, 1000);
  assert.equal(bonus.packs, 2000);

  const art = artworkFor(football);
  assert.deepEqual(artworkCoverage(football.knownCards, art), {
    base: { total: 3, exact: 1, simulated: 0, svg: 2 },
    variants: { total: 4, exact: 0, simulated: 2, svg: 2 },
  });
  const shown = art(football.knownCards[0]);
  assert(shown.kind === "exact");
  assert.equal(shown.src, "/card-art/fixture/FX26-Base-1.webp");
  // Pictures and the Topps Gold print run never leak into another box.
  const gold = {
    ...football.knownCards[0],
    id: "FX26-Gold-1",
    parallel: "Gold",
  };
  const simulated = art(gold);
  assert(simulated.kind === "simulated" && simulated.serial === null);
  assert.deepEqual(art(defaultBox.knownCards[0]), { kind: "svg" });

  const panel = renderToStaticMarkup(
    createElement(PricesPanel, {
      box: football,
      prices: {},
      initial: {},
      save: noop,
    }),
  );
  assert.match(panel, /Download Fixture price template/);
  const [template] = [...panel.matchAll(/href="data:text\/csv[^,]*,([^"]+)"/g)];
  const csv = decodeURIComponent(template[1]);
  const imported = importPrices(csv, football.knownCards, "2026-12-18");
  assert.equal(Object.keys(imported).length, 7);
  assert.throws(() => importPrices(csv, defaultBox.knownCards, "2026-12-18"));

  const chase = renderToStaticMarkup(
    createElement(Chase, {
      box: football,
      prices: {},
      costs: defaultCosts,
      share: noop,
    }),
  );
  assert.match(chase, /Ada Example among modeled packs/);
  const pack = renderToStaticMarkup(createElement(Pack, { box: football }));
  assert.match(pack, /FOOTBALL/);
  assert.match(pack, /3 TRADING CARDS/);
});
test("the selector shows sports only when there are several", () => {
  const render = (list: typeof many, box: typeof football) =>
    renderToStaticMarkup(
      createElement(BoxSelector, { catalog: list, box, choose: noop }),
    );
  const single = render(catalog, defaultBox);
  assert.equal(catalog.sports.length > 1, /optgroup/.test(single));
  assert.match(single, /20 packs × 12 cards/);
  assert.match(single, /\+ 1 Silver Pack \(not simulated\)/);
  assert.match(single, /\$239\.94/);

  const html = render(many, football);
  assert.match(html, /Filter by sport/);
  assert.deepEqual(
    [...html.matchAll(/optgroup label="([^"]+)"/g)].map((m) => m[1]),
    ["Baseball", "Football", "Hockey", "Demo"],
  );
  assert.match(html, /sportBadge football/);
  assert.match(html, /\+ 2 Promo Packs/);
  assert.match(html, /\$100\.00/);
});

// Values recorded from the single-box app before the catalog existed.
test("regression: the default model and its openings are unchanged", () => {
  assert.equal(hash(hobby), "21c0cdb56fa2cc144fba");
  assert.equal(hash(product), "e3ce53267cbb42c112b6");
  assert.equal(defaultBox.knownCards.length, 5252);
  const { open, chance } = engine(hobby),
    rng = random(7),
    stream = createHash("sha256");
  for (let i = 0; i < 200; i++)
    for (const unit of ["box", "pack"] as const)
      stream.update(JSON.stringify(open(unit, rng)));
  assert.equal(stream.digest("hex").slice(0, 20), "574434a851f981a88075");
  assert.equal(
    chance((c) => c.parallel === "Gold"),
    0.3379311623295719,
  );
  assert.equal(
    chance((c) => c.player === "Shohei Ohtani"),
    0.9050298163317567,
  );
});
test("regression: expected value and pull rates are unchanged", () => {
  const costs = { ...defaultCosts, price: 12000 };
  const prices: Prices = Object.fromEntries(
    defaultBox.knownCards.map((c, i) => [
      c.id,
      {
        cents: (i * 37) % 5000,
        date: "2026-12-18",
        source: "Test",
        samples: 0,
        provenance: "Invented",
      },
    ]),
  );
  const ev = runBatch({ prices, costs, seed: 92, n: 1000 }, undefined, hobby);
  assert.deepEqual(
    [ev.mean, ev.median, ev.p10, ev.p90],
    [455624, 455860, 439827, 471209],
  );
  const { counts } = hobbyBatch({ prices: {}, costs, seed: 100, n: 1000 });
  assert.equal(hash(counts), "0b8747de9599454bb4e3");
});
test("regression: Silver Pack, artwork and price import are unchanged", () => {
  // The Silver Pack is listed but has never been part of a simulated box.
  assert.deepEqual(defaultBox.unmodeledBonusPacks, [
    { name: "Silver Pack", packsPerBox: 1, cardsPerPack: 4 },
  ]);
  assert.equal(bonusPerBox(hobby), 0);
  assert.equal(opener(hobby, {}, defaultCosts, 1)("box").packs.length, 20);

  assert.deepEqual(
    artworkCoverage(defaultBox.knownCards, artworkFor(defaultBox)),
    {
      base: { total: 350, exact: 9, simulated: 0, svg: 341 },
      variants: { total: 4902, exact: 8, simulated: 208, svg: 4686 },
    },
  );
  assert.equal(
    hash(hobby.cards.map((c) => artworkFor(defaultBox)(c))),
    "709184f8cd07950e3e81",
  );

  assert.equal(defaultBox.priceTemplateUrl, "/topps-prices-template.csv");
  const csv = readFileSync("public" + defaultBox.priceTemplateUrl, "utf8");
  const imported = importPrices(csv, defaultBox.knownCards, "2026-12-18");
  assert.equal(Object.keys(imported).length, 11);
  assert.throws(() => importPrices(csv, demoBox.knownCards, "2026-12-18"));
});
