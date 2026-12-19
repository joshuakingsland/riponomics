import assert from "node:assert/strict";
import test from "node:test";
import { badgeThresholds, isPlainBase } from "../src/badges";
import { catalog, defaultBoxPrices, type Box } from "../src/boxes";
import { defaultCosts, type Prices } from "../src/pricing";
import { sortOpeningCards } from "../src/Results";
import {
  add,
  empty,
  purchase,
  reveal,
  totals,
  type Opening,
  type Session,
} from "../src/session";
import { filterSessionCards, sortSessionCards } from "../src/sessionCards";
import { decodeStore, encodeStore, freshStore } from "../src/storage";

const treasures = catalog.get("2025-panini-national-treasures-football-hobby");
const dynasty = catalog.get("2025-topps-dynasty-baseball-hobby");
const series2 = catalog.get("2026-topps-series-2-baseball-hobby");
const prizm = catalog.get("2025-panini-prizm-football-hobby");
const sets = [treasures, dynasty, series2, prizm];
const PAGE_SIZE = 20;

type Unit = Opening["unit"];
const mixed: Unit[] = ["box", "pack", "box", "pack", "pack", "box"];

/** Rips the units in order through the real session code. Oldest comes first. */
function ripAll(box: Box, units: Unit[], prices = defaultBoxPrices(box), seed = 1000) {
  let session: Session = empty;
  units.forEach((unit, i) => {
    const costs = { ...defaultCosts, price: box.startingPrices[unit] };
    const o = purchase(unit, costs, prices, seed + i, box.model);
    session = reveal(add(session, o), o.result.count);
  });
  assert.equal(session.history.length, units.length);
  return session;
}
/** Default prices without plain base cards, so some pulls are unpriced. */
function withoutBase(box: Box) {
  const prices: Prices = { ...defaultBoxPrices(box) };
  for (const card of box.knownCards) if (isPlainBase(card)) delete prices[card.id];
  return prices;
}
const cardCount = (history: Opening[]) =>
  history.reduce((sum, o) => sum + o.result.count, 0);
type Place = { ripIndex: number; packIndex: number; cardIndex: number };
const place = (p: Place) => [p.ripIndex, p.packIndex, p.cardIndex].join("/");

function assertDescending(cards: { cents: number; price: unknown }[], label: string) {
  cards.forEach((p, i) => {
    assert.equal(p.cents === -1, !p.price, `${label}: unpriced means -1 cents`);
    if (i)
      assert.ok(
        cards[i - 1].cents >= p.cents,
        `${label}: ${cards[i - 1].cents} before ${p.cents} at ${i}`,
      );
  });
}

test("the session list holds every card of every rip exactly once", () => {
  for (const box of sets) {
    const { history } = ripAll(box, mixed);
    const cards = sortSessionCards(history, box);
    assert.equal(cards.length, cardCount(history), box.id);
    assert.equal(cards.length, totals(history).count, box.id);
    assert.equal(new Set(cards.map(place)).size, cards.length, box.id);
    for (const p of cards) {
      const o = history[p.ripIndex];
      assert.equal(o.packs[p.packIndex][p.cardIndex], p.card, box.id);
      assert.equal(p.price, o.prices[p.card.id], box.id);
      assert.equal(p.isBonus, o.sources[p.packIndex].kind === "bonus", box.id);
    }
  }
});

test("rips from different sets can be listed together", () => {
  // Later boxes are newer, and history is newest first.
  const history = sets.flatMap((box) => ripAll(box, ["box", "pack"]).history);
  const cards = sortSessionCards(history);
  assert.equal(cards.length, cardCount(history));
  assertDescending(cards, "mixed sets");
  assert.equal(cards[0].cents, totals(history).highest);
});

test("an empty session lists nothing", () => {
  assert.deepEqual(sortSessionCards([]), []);
  assert.deepEqual(sortSessionCards([], treasures), []);
  assert.deepEqual(filterSessionCards([], "value", 500), []);
});

test("cards run highest to lowest across rips, starting with the best card", () => {
  for (const box of sets) {
    const { history } = ripAll(box, mixed);
    const cards = sortSessionCards(history, box);
    assertDescending(cards, box.id);
    const { best, highest } = totals(history);
    assert.equal(cards[0].cents, highest, box.id);
    // Cards can share the top price, so look for the best one among them.
    const top = cards.filter((p) => p.cents === highest).map((p) => p.card.id);
    assert.ok(top.includes(best!.id), box.id);
    assert.deepEqual(sortSessionCards(history), cards, box.id + ": box is optional");
  }
  // The order is by value, not one rip after another.
  const rips = sortSessionCards(ripAll(series2, mixed).history).map((p) => p.ripIndex);
  const switches = rips.filter((rip, i) => i && rip !== rips[i - 1]).length;
  assert.ok(switches >= mixed.length, switches + " switches between rips");
});

test("unpriced cards come last", () => {
  for (const box of [series2, prizm]) {
    const { history } = ripAll(box, mixed, withoutBase(box));
    const cards = sortSessionCards(history, box);
    const { missing, count } = totals(history);
    assert.ok(missing > 0 && missing < count, box.id + ": needs both kinds");
    assertDescending(cards, box.id);
    assert.ok(cards.slice(0, count - missing).every((p) => p.price), box.id);
    assert.ok(cards.slice(count - missing).every((p) => !p.price), box.id);
  }
});

test("ties break as they do in This rip", () => {
  for (const box of sets) {
    for (const prices of [defaultBoxPrices(box), withoutBase(box), {}]) {
      const { history } = ripAll(box, mixed, prices);
      const cards = sortSessionCards(history, box);
      // Everything the sort compares before falling back to draw order.
      const rank = (p: ReturnType<typeof sortOpeningCards>[number]) => [
        p.cents,
        box.groupOf(p.card.parallel) ?? "Base",
        p.card.player,
        p.card.number,
      ];
      const merged = sortOpeningCards(
        {
          sku: box.model.sku,
          prices,
          packs: history.flatMap((o) => o.packs),
          sources: history.flatMap((o) => o.sources),
        },
        box,
      );
      assert.deepEqual(cards.map(rank), merged.map(rank), box.id);
      // Within one rip, even the draw order must match the This rip tab.
      const drawn = (p: Omit<Place, "ripIndex">) => [p.packIndex, p.cardIndex];
      history.forEach((o, ripIndex) =>
        assert.deepEqual(
          cards.filter((p) => p.ripIndex === ripIndex).map(drawn),
          sortOpeningCards(o, box).map(drawn),
          box.id + " rip " + ripIndex,
        ),
      );
    }
  }
});

test("sorting is repeatable and leaves the session alone", () => {
  const { history } = ripAll(series2, mixed);
  const order = [...history];
  const packs = history.map((o) => o.packs.map((pack) => [...pack]));
  const first = sortSessionCards(history, series2);
  assert.deepEqual(sortSessionCards(history, series2), first);
  assert.ok(history.every((o, i) => o === order[i]));
  assert.deepEqual(history.map((o) => o.packs), packs);
});

test("each card names its rip, counted from the oldest", () => {
  for (const box of sets) {
    const { history } = ripAll(box, mixed);
    const cards = sortSessionCards(history, box);
    assert.deepEqual(
      [...new Set(cards.map((p) => p.ripIndex))].sort((a, b) => a - b),
      history.map((_, i) => i),
    );
    for (const p of cards) {
      const o = history[p.ripIndex];
      const number = history.length - p.ripIndex;
      // mixed is oldest first, so Rip 1 is mixed[0].
      const unit = mixed[number - 1];
      assert.equal(p.ripSeed, o.seed);
      assert.equal(p.ripSeed, 1000 + number - 1);
      assert.equal(p.ripLabel, `Rip ${number} (${unit === "box" ? "Box" : "Pack"})`);
      assert.equal(
        p.sourceLabel,
        `Rip ${number} · ${o.sources[p.packIndex].label}`,
      );
    }
  }
});

test("a new rip becomes index 0 and older rips keep their number", () => {
  const before = ripAll(treasures, ["box", "box"]);
  const after = ripAll(treasures, ["box", "box", "pack"]);
  const labels = (s: Session) =>
    new Map(sortSessionCards(s.history).map((p) => [p.ripIndex, p.ripLabel]));
  assert.deepEqual(
    [...labels(before)].sort(),
    [[0, "Rip 2 (Box)"], [1, "Rip 1 (Box)"]],
  );
  assert.deepEqual(
    [...labels(after)].sort(),
    [[0, "Rip 3 (Pack)"], [1, "Rip 2 (Box)"], [2, "Rip 1 (Box)"]],
  );
});

test("filters keep the order and agree with This rip", () => {
  for (const box of sets) {
    const { history } = ripAll(box, mixed);
    const cards = sortSessionCards(history, box);
    const { hit } = badgeThresholds(box);
    const all = filterSessionCards(cards, "all", hit);
    const hits = filterSessionCards(cards, "hits", hit);
    const value = filterSessionCards(cards, "value", hit);

    assert.deepEqual(all, cards, box.id);
    assert.deepEqual(hits, cards.filter((p) => !isPlainBase(p.card)), box.id);
    assert.deepEqual(value, hits.filter((p) => p.cents >= hit), box.id);
    assert.ok(hits.length > 0, box.id + ": needs hits");
    assert.ok(value.length <= hits.length && hits.length <= all.length, box.id);

    // Session counts are the sum of what This rip shows for each opening.
    const perRip = history.map((o) =>
      sortOpeningCards(o, box).filter((p) => !isPlainBase(p.card)),
    );
    assert.equal(hits.length, perRip.flat().length, box.id);
    assert.equal(
      value.length,
      perRip.flat().filter((p) => p.cents >= hit).length,
      box.id,
    );
  }
  // Dynasty "Base" cards are autographed patches, so none are plain.
  const patches = sortSessionCards(ripAll(dynasty, mixed).history);
  assert.equal(filterSessionCards(patches, "hits", 0).length, patches.length);
});

test("the value filter includes its limit and never shows plain base cards", () => {
  const cards = sortSessionCards(ripAll(series2, mixed).history);
  const hits = filterSessionCards(cards, "hits", 0);
  const limit = hits[Math.floor(hits.length / 2)].cents;
  const at = filterSessionCards(cards, "value", limit);
  const above = filterSessionCards(cards, "value", limit + 1);
  assert.equal(at.at(-1)!.cents, limit);
  assert.ok(above.length < at.length);
  assert.ok(above.every((p) => p.cents > limit));
  assert.ok(cards.some((p) => isPlainBase(p.card) && p.cents >= 1));
  assert.ok(filterSessionCards(cards, "value", 1).every((p) => !isPlainBase(p.card)));
});

test("pages of 20 show every card once and in order", () => {
  for (const box of sets) {
    const cards = sortSessionCards(ripAll(box, mixed).history, box);
    const pages = Array.from(
      { length: Math.ceil(cards.length / PAGE_SIZE) },
      (_, i) => cards.slice(i * PAGE_SIZE, (i + 1) * PAGE_SIZE),
    );
    assert.ok(pages.slice(0, -1).every((page) => page.length === PAGE_SIZE));
    assert.deepEqual(pages.flat().map(place), cards.map(place), box.id);
    assert.equal(new Set(pages.flat().map(place)).size, cards.length, box.id);
    for (let i = 1; i < pages.length; i++)
      assert.ok(pages[i - 1].at(-1)!.cents >= pages[i][0].cents, box.id);
  }
});

test("a session is saved as seeds only and lists the same cards after a reload", () => {
  for (const box of sets) {
    const prices = defaultBoxPrices(box);
    const session = ripAll(box, Array<Unit>(10).fill("box"), prices);
    const db = { ...freshStore(prices, box), session };
    const before = encodeStore(db, box, prices);
    const cards = sortSessionCards(session.history, box);
    const text = encodeStore(db, box, prices);
    assert.equal(text, before, box.id + ": listing cards must not change the save");
    assert.ok(text.length < 2000, `${box.id}: ${text.length} characters`);

    const saved = JSON.parse(text);
    assert.deepEqual(
      Object.keys(saved).sort(),
      ["box", "motion", "pack", "prices", "session", "unit", "v"],
    );
    assert.deepEqual(
      Object.keys(saved.session).sort(),
      ["costs", "history", "prices", "shown", "sku", "version"],
    );
    assert.deepEqual(saved.session.prices, [{ base: "default" }]);
    assert.equal(saved.session.history.length, 10);
    // Seed, unit, time, cost index and price index: no cards.
    for (const row of saved.session.history) {
      assert.equal(row.length, 5);
      assert.ok(row.every((n: unknown) => typeof n === "number"));
    }

    const back = decodeStore(text, box, prices).session;
    assert.deepEqual(sortSessionCards(back.history, box), cards, box.id);
  }
});
