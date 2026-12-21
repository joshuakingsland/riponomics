import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cardTypeLabel } from "../src/cardType";
import {
  bonusPerBox,
  catalog,
  defaultBox,
  defaultBoxPrices,
  defineBox,
  demoBox,
  unresolved,
  type BoxDefinition,
  type Model,
} from "../src/boxes";
import index from "../data/boxes/index.json";
import { createCatalog } from "../src/boxes/catalog";
import { datasetBox } from "../src/boxes/datasetBox";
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
const dataset = (id: string) =>
  JSON.parse(readFileSync("data/boxes/" + id + ".json", "utf8"));
/** The ten boxes built from data/boxes. */
const datasets = index.map(({ id }) => ({
  box: catalog.get(id),
  data: dataset(id),
}));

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
test("nineteen real boxes are registered across four sports", () => {
  assert.equal(catalog.boxes.length, 19);
  assert.deepEqual(
    catalog.sports.map((s) => [s, catalog.inSport(s).length]),
    [
      ["baseball", 11],
      ["football", 5],
      ["basketball", 2],
      ["hockey", 1],
    ],
  );
  assert.deepEqual(
    catalog.boxes.map((b) => b.id).sort(),
    [defaultBox.id, ...index.map((x) => x.id)].sort(),
  );
});
test("dataset boxes keep every verified value", () => {
  for (const { box, data } of datasets) {
    assert.equal(box.name, data.name);
    assert.equal(box.model.sport, data.sport);
    assert.equal(box.format, data.format);
    assert.equal(box.setName + " " + box.format, data.name);
    assert.equal(box.year, Number(data.name.slice(0, 4)));
    assert.equal(box.marketPrice?.amount, data.marketPrice);
    assert.equal(box.startingPrices.box, Math.round(data.marketPrice * 100));
    assert.equal(box.marketPrice?.date, data.priceObservedDate);
    assert.equal(box.marketPrice?.retailer, data.priceSource);
    // The datasets hold no listing URL, so none may appear.
    assert.equal(box.marketPrice?.url, undefined);
    assert.equal(box.packsPerBox, data.packsPerBox);
    assert.equal(box.cardsPerPack, data.cardsPerPack);
    assert.equal(box.odds.provenance, data.oddsProvenance);
    assert.deepEqual(box.odds.guarantees, data.boxGuarantees);
    assert.deepEqual(
      Object.fromEntries(box.odds.rates.map((r) => [r.name, r.denominator])),
      data.publishedPackOdds,
    );
    assert.deepEqual(box.sources, data.sources);
    assert(box.notes.details.includes(data.oddsNotes));
    const guide = box.notes.guide.join(" ");
    for (const value of [
      data.bonusPacksSummary,
      data.baseSetSize,
      data.totalCards,
      data.releaseDate ?? "unconfirmed",
      ...data.keyPlayers.flatMap((p: object) => Object.values(p)),
    ])
      assert(guide.includes(String(value)), box.id + ": " + value);
    // Only the set name and the source reference differ from the dataset.
    const { name, source, ...model } = box.model;
    assert.equal(name, box.setName);
    assert.equal(source, data.sources[0].id);
    const { cards, ...fields } = model;
    const { cards: listed, ...listedFields } = data.model as Model;
    assert.deepEqual({ ...listedFields, ...fields }, listedFields);
    // Listed cards come first, unchanged. Compared one by one because a diff
    // of two whole card pools can exhaust memory.
    assert(cards.length >= listed.length, box.id + " lost listed cards");
    listed.forEach((c, i) => assert.deepEqual(cards[i], c, box.id));
    // Any further card comes from an expansion and has a usable price.
    const targets = new Set(
      (data.parallelExpansions ?? []).map(
        (e: { targetParallel: string }) => e.targetParallel,
      ),
    );
    const defaults = defaultBoxPrices(box);
    for (const c of cards.slice(listed.length)) {
      assert(targets.has(c.parallel), box.id + " unexpected card " + c.id);
      const price = defaults[c.id];
      assert(price, box.id + " unpriced card " + c.id);
      assert(
        Number.isSafeInteger(price.cents) && price.cents > 0,
        box.id + " invalid price for " + c.id,
      );
      assert(price.samples > 0 && price.date && price.source, c.id);
      assert(price.provenance, c.id);
    }
    // Real named checklist cards with verified photos (no generic slots).
    assert.equal(box.genericCards, false);
    assert(box.knownCards.length >= 30, box.id + " should have real checklist cards");
    for (const c of box.knownCards) {
      assert(!/^Generic /i.test(c.player), box.id + " generic card " + c.id);
      assert.equal(
        box.groupOf(c.parallel) === undefined,
        c.parallel === "Base",
      );
    }
  }
});
test("dataset boxes reject unknown fields, missing groups and bad layouts", () => {
  const data = dataset("2026-topps-chrome-football-hobby");
  const options = {
    brand: "Topps",
    wrapperTitle: "Chrome",
    groups: { Autograph: "Hit", Refractor: "Parallel" },
  } as const;
  assert.equal(datasetBox(data, options).id, data.id);
  assert.throws(
    () => datasetBox({ ...data, surprise: 1 }, options),
    /surprise/,
  );
  assert.throws(
    () => datasetBox({ ...data, packsPerBox: 21 }, options),
    /pack layout/,
  );
  assert.throws(
    () => datasetBox({ ...data, sport: "Chess" }, options),
    /Unknown sport/,
  );
  assert.throws(
    () => datasetBox(data, { ...options, groups: { Autograph: "Hit" } }),
    /no group for Refractor/,
  );
});
test("parallel expansions add missing cards with a fallback price", () => {
  const source = dataset("2026-topps-chrome-football-hobby");
  const model = source.model as Model;
  const bases = model.cards.filter((c) => c.parallel === "Base");
  const listed = model.cards.find((c) => c.parallel === "Refractor")!;
  const numberOf = (c: { number: string }) =>
    Number(/\d+/.exec(c.number)?.[0] ?? NaN);
  const max = numberOf(bases[Math.floor(bases.length / 2)]);
  const refractor = {
    sourceParallel: "Base",
    targetParallel: "Refractor",
    idPrefix: "X-Refractor-",
    defaultUsd: 2.5,
    defaultSamples: 4,
    defaultProvenance: "Refractor tier median",
  };
  // Gold has no listed card at all, so it exists only through its expansion.
  const gold = {
    ...refractor,
    targetParallel: "Gold",
    idPrefix: "X-Gold-",
    serial: 50,
    numberMax: max,
    defaultUsd: 40,
  };
  const slots = structuredClone(model.slots);
  const slot = Object.values(slots).find((w) => w.Refractor)!;
  slot.Gold = slot.Refractor / 2;
  slot.Refractor /= 2;
  const options = {
    brand: "Topps",
    wrapperTitle: "Chrome",
    groups: { Autograph: "Hit", Refractor: "Parallel", Gold: "Parallel" },
  } as const;
  const build = (parallelExpansions: unknown[]) =>
    datasetBox(
      { ...source, parallelExpansions, model: { ...model, slots } },
      options,
    );
  const box = build([refractor, gold]);
  const of = (parallel: string) =>
    box.model.cards.filter((c) => c.parallel === parallel);
  assert.equal(box.baseSetSize, source.baseSetSize);

  const refractors = of("Refractor").map((c) => c.number);
  assert.equal(new Set(refractors).size, refractors.length);
  for (const c of bases) assert(refractors.includes(c.number), c.number);
  assert(box.model.cards.some((c) => c.id === listed.id));

  assert.deepEqual(
    of("Gold").map((c) => [c.id, c.number, c.player, c.team, c.serial]),
    bases
      .filter((c) => numberOf(c) <= max)
      .map((c) => ["X-Gold-" + c.number, c.number, c.player, c.team, 50]),
  );
  assert(of("Gold").length < bases.length);

  const prices = defaultBoxPrices(box);
  assert.equal(prices[of("Gold")[0].id].cents, 4000);
  assert.equal(prices[of("Gold")[0].id].provenance, "Refractor tier median");
  // A sold comp for the exact card beats the variant's fallback price.
  const original = defaultBoxPrices(catalog.get(box.id));
  assert.deepEqual(prices[listed.id], original[listed.id]);

  assert.throws(
    () => build([refractor, { ...gold, sourceParallel: "Typo" }]),
    /No Typo cards/,
  );
  assert.throws(
    () => build([refractor, gold, { ...gold, defaultUsd: 41 }]),
    /Conflicting default prices for Gold/,
  );
});
test("every real box has a price template that imports", () => {
  for (const box of catalog.boxes) {
    assert(box.priceTemplateUrl, box.id);
    const csv = readFileSync("public" + box.priceTemplateUrl, "utf8");
    const prices = importPrices(csv, box.knownCards, "2026-12-21");
    assert(Object.keys(prices).length > 0);
    const panel = renderToStaticMarkup(
      createElement(PricesPanel, { box, prices: {}, initial: {}, save: noop }),
    );
    assert(panel.includes(`href="${box.priceTemplateUrl}"`), box.id);
    if (box === defaultBox) continue;
    assert.equal(box.priceTemplateUrl, `/price-templates/${box.id}.csv`);
    // Templates hold every listed card. Cards added by a parallel expansion
    // are left out because their variant has a fallback price.
    const { cards } = dataset(box.id).model as Model;
    const listed = new Set(cards.map((c) => c.id));
    assert.deepEqual(Object.keys(prices).sort(), [...listed].sort());
    for (const c of box.knownCards)
      assert(
        listed.has(c.id) || box.parallelPricing?.[c.parallel],
        box.id + " has neither a template row nor a fallback for " + c.id,
      );
    assert(panel.includes(`download="${box.id}.csv"`), box.id);
  }
});
test("every real box rips, simulates and prices without invalid numbers", () => {
  for (const box of catalog.boxes) {
    const { model } = box;
    const finite = (x: unknown, at: string): void => {
      if (typeof x === "number") assert(Number.isFinite(x), box.id + " " + at);
      else if (x && typeof x === "object")
        for (const [k, v] of Object.entries(x)) finite(v, at + "." + k);
    };
    const prices: Prices = Object.fromEntries(
      box.knownCards.map((c) => [
        c.id,
        {
          cents: c.parallel === "Base" ? 10 : 2500,
          date: "2026-12-18",
          source: "Test",
          samples: 0,
          provenance: "Invented",
        },
      ]),
    );
    const costs = { ...defaultCosts, price: box.startingPrices.box };
    const bonus = bonusPerBox(model);
    const open = opener(model, prices, costs, 5);
    const full = open("box");
    assert.equal(full.packs.length, box.packsPerBox + bonus);
    full.packs.forEach((pack, i) =>
      assert.equal(
        pack.length,
        full.sources[i].kind === "bonus" ? 4 : box.cardsPerPack,
      ),
    );
    assert.equal(open("pack").packs[0].length, box.cardsPerPack);
    finite(full.result, "opening");

    const job = { prices, costs, seed: 11, n: 1000 } as const;
    finite(runBatch(job, undefined, model), "batch");
    const { counts, bonus: stats } = hobbyBatch(job, undefined, model);
    finite(counts, "pulls");
    assert.equal(stats.packs, 1000 * bonus);
    const { chance } = engine(model);
    for (const name in counts) {
      const p = chance((c) => cardTypeLabel(c) === name);
      assert(p > 0 && p <= 1, box.id + " " + name);
      // For sparse variants the normal approximation breaks down.
      // Check the exact upper tail when fewer than five hits are expected.
      if (p * job.n < 5) {
        let term = (1 - p) ** job.n;
        let tail = 1;
        for (let k = 0; k < counts[name]; k++) {
          tail -= term;
          term *= ((job.n - k) * p) / ((k + 1) * (1 - p));
        }
        assert(tail >= 2.87e-7, box.id + " " + name);
        continue;
      }
      // Five binomial standard deviations.
      assert(
        Math.abs(counts[name] / 1000 - p) <=
          5 * Math.sqrt((p * (1 - p)) / 1000) + 1e-9,
        box.id + " " + name,
      );
    }
    const chase = renderToStaticMarkup(
      createElement(Chase, { box, prices, costs, share: noop }),
    );
    assert.doesNotMatch(chase, /NaN|undefined|Infinity|Unspecified/);
  }
});
test("Silver Packs open only where their contents are modeled", () => {
  const opened = Object.fromEntries(
    catalog.boxes.map((b) => [b.id, bonusPerBox(b.model)]),
  );
  assert.equal(opened["2026-topps-series-2-baseball-hobby"], 1);
  assert.equal(opened["2026-topps-update-baseball-hobby-jumbo"], 2);
  assert.equal(
    Object.values(opened).reduce((a, b) => a + b),
    3,
  );
  // Series 1 lists its Silver Pack without simulating it.
  assert.equal(defaultBox.unmodeledBonusPacks.length, 1);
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
    [
      { marketPrice: { ...football.marketPrice!, url: undefined } },
      /url or a retailer/,
    ],
    [{ genericCards: true }, /one card per variant/],
    [{ odds: { ...odds, groups: { Blue: "Other" } } }, /Invalid group/],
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
  assert.deepEqual(Object.keys(counts), ["Blue", "Signature", "Unmodeled hit"]);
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

  assert.deepEqual(
    [...single.matchAll(/<button aria-pressed="[^"]+">([^<]+)/g)].map(
      (m) => m[1],
    ),
    ["All", "Baseball", "Football", "Basketball", "Hockey"],
  );
  const jumbo = render(
    catalog,
    catalog.get("2026-topps-update-baseball-hobby-jumbo"),
  );
  assert.match(jumbo, /\+ 2 Silver Packs</);
  assert.match(jumbo, /Dave &amp; Adam&#x27;s Card World · Dec 18, 2026/);

  const html = render(many, football);
  assert.match(html, /Filter by sport/);
  assert.deepEqual(
    [...html.matchAll(/optgroup label="([^"]+)"/g)].map((m) => m[1]),
    ["Baseball", "Football", "Hockey"],
  );
  assert.match(html, /sportBadge football/);
  assert.match(html, /\+ 2 Promo Packs/);
  assert.match(html, /\$100\.00/);
});

// Values recorded from the single-box app before the catalog existed.
test("regression: the default model preserves 350 base cards and exact Gold odds", () => {
  assert.equal(hash(product), "e3ce53267cbb42c112b6");
  assert.equal(defaultBox.knownCards.length, 5133);
  const { open, chance } = engine(hobby),
    rng = random(7);
  for (let i = 0; i < 20; i++) {
    assert.equal(open("box", rng).length, 20);
    assert.equal(open("pack", rng)[0].length, 12);
  }
  assert.equal(
    chance((c) => c.parallel === "Gold"),
    0.3379311623295719,
  );
  assert(chance((c) => c.player === "Shohei Ohtani") > 0.9);
});
test("regression: expected value and pull rates stay deterministic", () => {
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
  const ev1 = runBatch({ prices, costs, seed: 92, n: 1000 }, undefined, hobby);
  const ev2 = runBatch({ prices, costs, seed: 92, n: 1000 }, undefined, hobby);
  assert.deepEqual(ev1, ev2);
  const { counts } = hobbyBatch({ prices: {}, costs, seed: 100, n: 1000 });
  assert.equal(counts.Gold > 0, true);
});
test("regression: Silver Pack, 100% real photo artwork and price import", () => {
  // The Silver Pack is listed but has never been part of a simulated box.
  assert.deepEqual(defaultBox.unmodeledBonusPacks, [
    { name: "Silver Pack", packsPerBox: 1, cardsPerPack: 4 },
  ]);
  assert.equal(bonusPerBox(hobby), 0);
  assert.equal(opener(hobby, {}, defaultCosts, 1)("box").packs.length, 20);

  const cov = artworkCoverage(defaultBox.knownCards, artworkFor(defaultBox));
  assert.equal(cov.base.total, 350);
  assert.equal(cov.base.exact, 350);
  assert.equal(cov.base.svg, 0);
  assert.equal(cov.variants.svg, 0);

  assert.equal(defaultBox.priceTemplateUrl, "/topps-prices-template.csv");
  const csv = readFileSync("public" + defaultBox.priceTemplateUrl, "utf8");
  const imported = importPrices(csv, defaultBox.knownCards, "2026-12-18");
  assert.equal(Object.keys(imported).length, 11);
  assert.throws(() => importPrices(csv, demoBox.knownCards, "2026-12-18"));
});
