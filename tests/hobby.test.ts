import test from "node:test";
import assert from "node:assert/strict";
import { hobby, knownCards, real, rateIndex, unresolved } from "../src/model";
import { engine, random } from "../src/engine";
import { defaultCosts } from "../src/pricing";
import { purchase, serialize, restore, empty, add } from "../src/session";
import { hobbyBatch } from "../src/stats";
import base from "../data/topps-base.json";

const model = engine(hobby);
test("Hobby checklist preserves all official base subjects and team records", () => {
  const subjects = knownCards.filter((c) => c.parallel === "Base");
  assert.equal(subjects.length, 350);
  assert.deepEqual(
    Object.fromEntries(subjects.map((c) => [c.number, c.player])),
    base,
  );
  for (const [id, name, team] of [
    ["1", "Aaron Judge", "New York Yankees"],
    ["200", "Shohei Ohtani", "Los Angeles Dodgers"],
    ["350", "Mike Trout", "Angels"],
  ]) {
    const card = subjects.find((c) => c.number === id);
    assert.equal(card?.player, name);
    assert.equal(card?.team, team);
  }
  assert.equal(
    knownCards.find((c) => c.number === "T91-100")?.player,
    "Shohei Ohtani",
  );
  assert.equal(rateIndex.size, 30);
});
test("Estimated Hobby layout, price isolation, replay and exclusive guarantee", () => {
  const r = random(329);
  for (let i = 0; i < 500; i++) {
    const packs = model.open("box", r);
    assert.equal(packs.length, 20);
    for (const pack of packs) assert.equal(pack.length, 12);
    const plain = packs.flat().filter((c) => c.parallel === "Base");
    assert.equal(new Set(plain.map((c) => c.number)).size, plain.length);
    assert.equal(
      packs
        .flat()
        .filter(
          (c) =>
            c.parallel === unresolved ||
            rateIndex.get(c.parallel)?.group === "Hit",
        ).length,
      1,
    );
  }
  const o = purchase("box", defaultCosts, {}, 41, hobby);
  assert.equal(o.result.missing, 240);
  assert.equal(o.result.profit, null);
  const s = add(empty, o);
  assert.deepEqual(restore(serialize(s, hobby)), s);
  assert.equal(model.open("pack", r)[0].length, 12);
});
test("Box chance agrees with checklist sampling and published marginal mapping", () => {
  const close = (x: number, y: number) => assert(Math.abs(x - y) < 1e-11);
  close(
    model.chance((c) => c.id === "S126-Base-200"),
    (219 + 20 * hobby.slots.Feature.Base) / 350,
  );
  for (const row of real.rates) {
    close(
      model.chance((c) => c.parallel === row.name),
      row.group === "Hit"
        ? 20 / row.denominator
        : 1 - (1 - 1 / row.denominator) ** 20,
    );
  }
  close(
    model.chance((c) => c.parallel === unresolved),
    hobby.slots.Hit[unresolved],
  );
  close(
    model.chance(() => false),
    0,
  );
  close(
    model.chance(() => true),
    1,
  );
});
test("10,000 seeded Hobby boxes match implied box rates within five binomial standard deviations", () => {
  const { counts, bonus } = hobbyBatch({
    n: 10000,
    seed: 100,
    prices: {},
    costs: defaultCosts,
    sku: hobby.sku,
  });
  // The Silver Pack is not modeled, so no bonus results may appear.
  assert.equal(bonus.openings, 10000);
  assert.equal(bonus.packs, 0);
  for (const row of real.rates) {
    const p = model.chance((c) => c.parallel === row.name);
    assert(
      Math.abs(counts[row.name] - 10000 * p) <
        5 * Math.sqrt(10000 * p * (1 - p)),
      row.name,
    );
  }
  console.log(
    "Hobby boxes with ≥1 Gold and ≥1 Rainbow Foil respectively",
    counts.Gold,
    counts["Rainbow Foil"],
  );
});
