import test from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../src/boxes";
import {
  boxLayout,
  product,
  validate,
  type BonusPack,
  type Model,
  type SlotRule,
} from "../src/model";
import { engine, opener, random } from "../src/engine";
import { defaultCosts, priceCards, type Prices } from "../src/pricing";
import { createHash } from "node:crypto";

// Invented fixtures. Counts, odds and prices do not describe a real product.
const silverPack: BonusPack = {
  id: "silver",
  name: "Synthetic Silver Pack",
  packsPerBox: 2,
  cardsPerPack: 4,
  slots: ["Chrome", "Chrome", "Chrome", "Chrome"],
  includedInBox: true,
};
const chromeCards = [1, 2, 3].map((n) => ({
  id: "PL26-C" + n,
  number: "C" + n,
  player: "Chrome Tester " + n,
  team: "Fixtures",
  subset: "Synthetic",
  parallel: "Chrome",
  serial: null,
}));
const build = (patch: Partial<Model>) =>
  validate({
    ...product,
    slots: { ...product.slots, Chrome: { Chrome: 1 } },
    cards: [...product.cards, ...chromeCards],
    ...patch,
  });
const rule = (patch: Partial<SlotRule> = {}): SlotRule => ({
  name: "Synthetic insert",
  slot: "Chrome",
  probability: 0.3,
  replacement: "replace-base",
  ...patch,
});
const isChrome = (c: { parallel: string }) => c.parallel === "Chrome";
const near = (actual: number, expected: number, tolerance = 1e-12) =>
  assert(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);
/** Observed count within five binomial standard deviations. */
const plausible = (count: number, n: number, p: number) =>
  near(count, n * p, 5 * Math.sqrt(n * p * (1 - p)));

test("models without new options replay earlier seeds exactly", () => {
  const { open } = engine(product),
    rng = random(7),
    hash = createHash("sha256");
  for (let i = 0; i < 500; i++)
    for (const unit of ["box", "pack"] as const)
      hash.update(JSON.stringify(open(unit, rng)));
  // Recorded from the engine before bonus packs and rules were added.
  assert.equal(hash.digest("hex").slice(0, 20), "c31cfe48748334df81ff");
});
test("bonus packs open after the box packs, are tagged and count toward totals", () => {
  const m = build({ bonusPacks: [silverPack] });
  const prices: Prices = Object.fromEntries(
    m.cards.map((c) => [
      c.id,
      {
        cents: isChrome(c) ? 1000 : 0,
        date: "2026-12-18",
        source: "Test",
        samples: 0,
        provenance: "Invented",
      },
    ]),
  );
  const costs = { ...defaultCosts, fee: 0, outbound: 0, supplies: 0 };
  const open = opener(m, prices, costs, 5);
  for (let i = 0; i < 100; i++) {
    const { packs, sources, result } = open("box");
    assert.deepEqual(
      packs.map((p) => p.length),
      [8, 8, 8, 8, 8, 8, 2, 4, 4],
    );
    assert.equal(sources.length, packs.length);
    const silver = packs.filter((_, j) => sources[j].bonusPackId === "silver");
    assert.equal(silver.length, 2);
    assert(silver.flat().every(isChrome));
    assert.equal(result.count, 58);
    assert.equal(result.gross, 8000);
    assert.equal(result.net, 8000);
    assert.equal(result.profit, 8000 - costs.price);
    assert.deepEqual(result, priceCards(packs.flat(), prices, costs));
  }
  const { packs, sources } = open("pack");
  assert.equal(packs.length, 1);
  assert.deepEqual(sources, [{ kind: "regular", label: "Pack 1" }]);
  assert.equal(packs[0].length, 8);
  assert.deepEqual(
    boxLayout(m)
      .slice(6)
      .map((p) => p.source.label),
    ["Bonus pack", "Synthetic Silver Pack 1", "Synthetic Silver Pack 2"],
  );
  near(
    engine(m).chance((c) => c.id === "PL26-C1"),
    1 - (2 / 3) ** 8,
  );
});
test("bonus packs left out of the box add no cards or probability", () => {
  const m = build({ bonusPacks: [{ ...silverPack, includedInBox: false }] });
  assert.equal(engine(m).open("box", random(1)).length, 7);
  assert.equal(engine(m).chance(isChrome), 0);
});
test("a replacement takes a base position and keeps every pack at full size", () => {
  const m = build({ rules: [rule()] });
  const { open, chance } = engine(m),
    rng = random(11),
    boxes = 5000;
  let chrome = 0;
  for (let i = 0; i < boxes; i++) {
    const packs = open("box", rng);
    packs.slice(0, 6).forEach((pack) => {
      const hits = pack.filter(isChrome).length;
      assert.equal(pack.length, 8);
      assert.equal(pack.filter((c) => c.parallel === "Base").length, 7 - hits);
      chrome += hits;
    });
    assert.equal(packs[6].length, 2);
  }
  plausible(chrome, boxes * 6, 0.3);
  near(chance(isChrome), 1 - 0.7 ** 6);
});
test("a dedicated slot adds a card only when it triggers", () => {
  const m = build({ rules: [rule({ replacement: "dedicated" })] });
  const { open, chance } = engine(m),
    rng = random(12),
    boxes = 5000;
  let chrome = 0;
  for (let i = 0; i < boxes; i++)
    for (const pack of open("box", rng).slice(0, 6)) {
      const hits = pack.filter(isChrome).length;
      assert.equal(pack.length, 8 + hits);
      assert.equal(pack.filter((c) => c.parallel === "Base").length, 7);
      chrome += hits;
    }
  plausible(chrome, boxes * 6, 0.3);
  near(chance(isChrome), 1 - 0.7 ** 6);
});
test("simultaneous replacements claim different positions, also in bonus packs", () => {
  const m = build({
    rules: [rule({ probability: 1 }), rule({ name: "Two", probability: 1 })],
    bonusPacks: [
      {
        ...silverPack,
        slots: ["Chrome", "Base", "Base", "Base"],
        rules: [rule({ probability: 1 })],
      },
    ],
  });
  const packs = engine(m).open("box", random(3));
  for (const pack of packs.slice(0, 6)) {
    assert.equal(pack.length, 8);
    assert.equal(pack.filter(isChrome).length, 2);
  }
  for (const pack of packs.slice(7)) {
    assert.equal(pack.length, 4);
    assert.equal(pack.filter(isChrome).length, 2);
  }
});
test("exact chance agrees with sampling when base cards are unique per box", () => {
  // 48 base cards, at most 2 × 8 base positions.
  const m = build({
    uniqueBase: true,
    packs: 2,
    rules: [
      rule({ probability: 0.6 }),
      rule({ name: "Extra", probability: 0.4, replacement: "dedicated" }),
    ],
  });
  const base = m.cards.filter((c) => c.parallel === "Base");
  const { open, chance } = engine(m),
    rng = random(21),
    n = 20000;
  const match = (c: { id: string }) => c.id === base[0].id;
  // Given k base cards drawn without replacement, the chance is k / pool size.
  near(chance(match), (2 * (7 - 0.6)) / base.length);
  near(chance(isChrome), 1 - (0.4 * 0.6) ** 2);
  let found = 0;
  for (let i = 0; i < n; i++) {
    const cards = open("box", rng).flat();
    const plain = cards.filter((c) => c.parallel === "Base");
    assert.equal(new Set(plain.map((c) => c.id)).size, plain.length);
    if (cards.some(match)) found++;
  }
  plausible(found, n, chance(match));
});
test("invalid bonus packs and rules are rejected", () => {
  for (const bad of [
    { bonusPacks: [{ ...silverPack, cardsPerPack: 3 }] },
    { bonusPacks: [{ ...silverPack, packsPerBox: 0 }] },
    { bonusPacks: [silverPack, silverPack] },
    { bonusPacks: [{ ...silverPack, slots: Array(4).fill("Oops") }] },
    // No base position is available inside the Silver Pack.
    { bonusPacks: [{ ...silverPack, rules: [rule()] }] },
    { rules: [rule({ slot: "Oops" })] },
    { rules: [rule({ slot: "Base" })] },
    { rules: [rule({ probability: 0 })] },
    { rules: [rule({ probability: 1.1 })] },
    { rules: [rule({ replacement: "other" as "dedicated" })] },
    { rules: Array(8).fill(rule()) },
    // The guaranteed hit already uses one of the seven base positions.
    {
      rules: Array(7).fill(rule()),
      guarantee: { ...product.guarantee, index: 0 },
    },
  ])
    assert.throws(() => build(bad), JSON.stringify(bad));
  assert.doesNotThrow(() => build({ rules: Array(7).fill(rule()) }));
});

test("uniquePools prevents duplicate pulls within a single box across all 11 hobby boxes", () => {
  for (const box of catalog.boxes) {
    const m = box.model;
    assert.equal(m.uniquePools, true, box.id + " must enable uniquePools");
    const poolSize: Record<string, number> = Object.create(null);
    for (const c of m.cards) poolSize[c.parallel] = (poolSize[c.parallel] ?? 0) + 1;

    const eng = engine(m);
    for (const seed of [1, 42, 999]) {
      const runA = eng.open("box", random(seed)).flat();
      const runB = eng.open("box", random(seed)).flat();
      assert.deepEqual(
        runA.map((c) => c.id),
        runB.map((c) => c.id),
        box.id + " deterministic replay for seed " + seed,
      );

      const byParallel: Record<string, string[]> = Object.create(null);
      for (const c of runA) (byParallel[c.parallel] ??= []).push(c.id);

      for (const [parallel, ids] of Object.entries(byParallel)) {
        const uniqueCount = new Set(ids).size;
        const size = poolSize[parallel];
        if (ids.length <= size) {
          assert.equal(
            uniqueCount,
            ids.length,
            `${box.id} [${parallel}] seed ${seed}: expected 0 duplicates (${uniqueCount}/${ids.length})`,
          );
        } else {
          // Pool smaller than draw count: must exhaust every unique card before repeating
          assert.equal(
            uniqueCount,
            size,
            `${box.id} [${parallel}] seed ${seed}: expected all ${size} unique cards before wrap, got ${uniqueCount}`,
          );
        }
      }
    }
  }
});
