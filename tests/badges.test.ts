import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { badgeThresholds } from "../src/badges";
import { catalog, defaultBoxPrices, type Box, type Card } from "../src/boxes";
import { defaultCosts, type Prices } from "../src/pricing";
import {
  OpeningResult,
  isPlainBase,
  pullTier,
  sortOpeningCards,
} from "../src/Results";
import { purchase, type Opening } from "../src/session";

/** Whole dollars, worked out by hand from each box price. */
const expected: Record<string, [hit: number, chase: number]> = {
  "2026-topps-series-1-baseball-hobby": [25, 85],
  "2026-topps-series-2-baseball-hobby": [15, 50],
  "2026-topps-update-baseball-hobby-jumbo": [35, 125],
  "2026-topps-chrome-update-baseball-hobby": [45, 150],
  "2026-bowman-chrome-baseball-hobby": [60, 200],
  "2026-topps-allen-ginter-baseball-hobby": [19, 65],
  "2026-topps-chrome-football-hobby": [50, 175],
  "2025-panini-prizm-football-hobby": [75, 250],
  "2026-bowman-football-hobby": [35, 125],
  "2026-27-topps-hoops-basketball-hobby": [19, 65],
  "2026-27-upper-deck-series-1-hockey-hobby": [14, 50],
  "2025-panini-national-treasures-football-hobby": [275, 975],
  "2025-topps-dynasty-baseball-hobby": [950, 1875],
  "2025-26-panini-prizm-basketball-hobby": [25, 95],
  "2025-bowman-draft-baseball-hobby": [95, 325],
  "2026-topps-chrome-baseball-hobby": [50, 175],
  "2026-bowman-baseball-hobby": [40, 150],
  "2026-topps-heritage-baseball-hobby": [20, 70],
  "2025-topps-chrome-football-hobby": [45, 150],
  "2026-topps-stadium-club-football-hobby": [18, 65],
};
const treasures = catalog.get("2025-panini-national-treasures-football-hobby");
const dynasty = catalog.get("2025-topps-dynasty-baseball-hobby");
const draft = catalog.get("2025-bowman-draft-baseball-hobby");

/** One card of every variant that can earn a badge. */
function badgeable(box: Box): Card[] {
  const cards = new Map<string, Card>();
  for (const card of box.knownCards)
    if (!isPlainBase(card) && !cards.has(card.parallel))
      cards.set(card.parallel, card);
  assert(cards.size > 0, box.id);
  return [...cards.values()];
}
function assertTier(box: Box, dollars: number, tier: "hit" | "chase" | null) {
  const cents = Math.round(dollars * 100);
  for (const card of badgeable(box))
    assert.equal(
      pullTier({ card, cents }, box),
      tier,
      `${box.id} ${card.parallel} at $${dollars}`,
    );
}

const open = (box: Box, seed: number, prices: Prices) =>
  purchase("box", defaultCosts, prices, seed, box.model);

/** What one opening shows: the pill, and the price and badge of each tile. */
function render(opening: Opening) {
  const html = renderToStaticMarkup(
    createElement(OpeningResult, { opening, share: () => {} }),
  );
  const tiles = html
    .split(/(?=<button[^>]*class="pullTile)/)
    .slice(1)
    .map((tile) => {
      const price = /class="pullPrice[^"]*">\$([\d,]+\.\d\d)</.exec(tile);
      return {
        cents: price ? Math.round(+price[1].replace(/,/g, "") * 100) : -1,
        badge: /class="pullBadge[^"]*">(\w+)</.exec(tile)?.[1] ?? null,
        tone: /class="pullTile( tier\w+)?"/.exec(tile)?.[1]?.trim() ?? null,
      };
    });
  const pill = /\$([\d,]+)\+ \((\d+)\)/.exec(html);
  assert(pill, "no value pill");
  return { html, tiles, pill: { label: `$${pill[1]}+`, count: +pill[2] } };
}

test("thresholds scale with the price of every box", () => {
  assert.deepEqual(
    Object.fromEntries(
      catalog.boxes.map((box) => {
        const { hit, chase } = badgeThresholds(box);
        return [box.id, { hit, chase }];
      }),
    ),
    Object.fromEntries(
      Object.entries(expected).map(([id, [hit, chase]]) => [
        id,
        { hit: hit * 100, chase: chase * 100 },
      ]),
    ),
  );
});

test("the demo box uses its default price and the $5 and $25 floors", () => {
  const { hit, chase } = badgeThresholds(catalog.demos[0]);
  assert.deepEqual([hit, chase], [500, 2500]);
});

test("cheap cards in expensive boxes get no badge", () => {
  for (const dollars of [8.64, 10, 20, 28, 54, 64])
    assertTier(treasures, dollars, null);
  for (const dollars of [28, 54]) assertTier(draft, dollars, null);
  // $280 is the modeled floor of a Dynasty autographed patch.
  for (const dollars of [280, 500]) assertTier(dynasty, dollars, null);
});

test("Dynasty is a HIT from $950 and a CHASE from $1,875", () => {
  assertTier(dynasty, 949.99, null);
  assertTier(dynasty, 950, "hit");
  assertTier(dynasty, 1874.99, "hit");
  assertTier(dynasty, 1875, "chase");
  assertTier(dynasty, 40_000, "chase");
});

test("badges change exactly at the thresholds, whatever the variant", () => {
  for (const box of catalog.boxes) {
    const [hit, chase] = expected[box.id];
    assertTier(box, hit - 0.01, null);
    assertTier(box, hit, "hit");
    assertTier(box, chase - 0.01, "hit");
    assertTier(box, chase, "chase");
    // Unpriced cards are ranked with -1 cents.
    assertTier(box, -0.01, null);
  }
});

test("plain base cards never get a badge at any price in any box", () => {
  for (const box of catalog.all) {
    const base = box.knownCards.filter(isPlainBase);
    // Every Dynasty card, "Base" included, is an autographed patch.
    if (box !== dynasty) assert(base.length > 0, box.id);
    const { hit, chase } = badgeThresholds(box);
    for (const card of base)
      for (const cents of [0, 500, 2500, hit, chase, 99_999_999])
        assert.equal(pullTier({ card, cents }, box), null, card.id);
  }
});

test("the value pill names the HIT threshold and counts cards that reach it", () => {
  for (const box of catalog.boxes) {
    const [hit] = expected[box.id];
    const prices = defaultBoxPrices(box);
    for (let seed = 1; seed <= 5; seed++) {
      const opening = open(box, seed, prices);
      const { pill, html } = render(opening);
      const where = `${box.id} seed ${seed}`;
      assert.equal(pill.label, `$${hit}+`, where);
      assert.equal(
        pill.count,
        sortOpeningCards(opening, box).filter(
          (p) => !isPlainBase(p.card) && p.cents >= hit * 100,
        ).length,
        where,
      );
      assert(!html.includes("$5+"), where);
    }
  }
});

test("the value pill leaves out plain base cards", () => {
  const box = catalog.defaultBox;
  const [hit] = expected[box.id];
  const prices: Prices = Object.fromEntries(
    box.knownCards.map((c) => [
      c.id,
      {
        cents: hit * 100,
        date: "2026-12-18",
        source: "T",
        samples: 1,
        provenance: "T",
      },
    ]),
  );
  const opening = open(box, 1, prices);
  const others = opening.packs
    .flat()
    .filter((c) => prices[c.id] && !isPlainBase(c)).length;
  assert(others > 0 && others < opening.result.count);
  assert.equal(render(opening).pill.count, others);
});

test("rendered National Treasures tiles are badged by value alone", () => {
  const prices = defaultBoxPrices(treasures);
  const [hit, chase] = expected[treasures.id].map((d) => d * 100);
  const seen = { cheap: 0, hit: 0, chase: 0 };
  // Seeds are searched, so the test survives checklist and price updates.
  for (let seed = 1; !(seen.cheap && seen.hit && seen.chase); seed++) {
    assert(seed <= 500, "No seeds show every kind of card");
    const opening = open(treasures, seed, prices);
    const { tiles } = render(opening);
    // All ten cards fit on the first page.
    assert.equal(tiles.length, opening.result.count);
    const ranked = sortOpeningCards(opening, treasures);
    tiles.forEach((tile, i) => {
      const { card, cents } = ranked[i];
      const where = `seed ${seed}, $${cents / 100}`;
      assert.equal(tile.cents, cents, where);
      const plain = isPlainBase(card);
      const want =
        plain || cents < hit ? null : cents < chase ? "HIT" : "CHASE";
      assert.equal(tile.badge, want, where);
      assert.equal(
        tile.tone,
        want && (want === "HIT" ? "tierHit" : "tierChase"),
        where,
      );
      if (want) seen[want === "HIT" ? "hit" : "chase"]++;
      else if (!plain && cents >= 800 && cents <= 6400) seen.cheap++;
    });
  }
});
