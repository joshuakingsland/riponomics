import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import index from "../data/boxes/index.json";
import { boxLayout, type Model } from "../src/model";
const retailers: Record<string, string> = {
  "2025-panini-national-treasures-football-hobby": "Matt's Dugout",
  "2025-topps-dynasty-baseball-hobby": "Fast Break Trading Cards",
  "2025-26-panini-prizm-basketball-hobby": "Break Point Cards",
  "2025-bowman-draft-baseball-hobby": "Chicago Sports Cards",
  "2026-topps-chrome-baseball-hobby": "Steel City Collectibles",
  "2026-bowman-baseball-hobby": "Midwest Cards",
  "2026-topps-heritage-baseball-hobby": "Steel City Collectibles",
  "2025-topps-chrome-football-hobby": "Midwest Cards",
  "2026-topps-stadium-club-football-hobby": "Fanatics",
};
/** Boxes whose price was observed after 2026-12-19. */
const laterObserved = new Set([
  "2026-topps-chrome-baseball-hobby",
  "2026-bowman-baseball-hobby",
  "2026-topps-heritage-baseball-hobby",
  "2025-topps-chrome-football-hobby",
  "2026-topps-stadium-club-football-hobby",
]);
const expected = {
  "2025-panini-national-treasures-football-hobby": [2770, 1, 10, 0],
  "2025-topps-dynasty-baseball-hobby": [3750, 1, 1, 0],
  "2025-26-panini-prizm-basketball-hobby": [268, 12, 12, 0],
  "2025-bowman-draft-baseball-hobby": [950, 12, 32, 0],
  "2026-topps-chrome-baseball-hobby": [479.95, 20, 4, 0],
  "2026-bowman-baseball-hobby": [399.95, 20, 8, 0],
  "2026-topps-heritage-baseball-hobby": [199.95, 20, 8, 0],
  "2025-topps-chrome-football-hobby": [429.95, 20, 4, 0],
  "2026-topps-stadium-club-football-hobby": [179.99, 16, 8, 0],

  "2026-topps-chrome-update-baseball-hobby": [444.95, 20, 4, 0],
  "2026-topps-update-baseball-hobby-jumbo": [374.95, 10, 40, 2],
  "2026-topps-series-2-baseball-hobby": [149.95, 20, 12, 1],
  "2026-bowman-chrome-baseball-hobby": [579.95, 6, 10, 0],
  "2026-topps-allen-ginter-baseball-hobby": [189.95, 24, 8, 0],
  "2026-topps-chrome-football-hobby": [509.95, 20, 4, 0],
  "2025-panini-prizm-football-hobby": [749.95, 12, 12, 0],
  "2026-bowman-football-hobby": [364.95, 20, 8, 0],
  "2026-27-topps-hoops-basketball-hobby": [189.95, 20, 6, 0],
  "2026-27-upper-deck-series-1-hockey-hobby": [139.95, 12, 12, 0],
};
test("approved catalog", () =>
  assert.deepEqual(
    index.map((x) => x.id).sort(),
    Object.keys(expected).sort(),
  ));
for (const { file, priceTemplate, sourceUrls, ...entry } of index)
  test(entry.id, () => {
    const { id, packsPerBox: p, cardsPerPack: c } = entry;
    assert.equal(file, `data/boxes/${id}.json`);
    assert.equal(priceTemplate, `public/price-templates/${id}.csv`);
    const b = JSON.parse(readFileSync(file, "utf8"));
    for (const [key, value] of Object.entries(entry))
      assert.deepEqual(b[key], value);
    for (const key of [
      "name",
      "sport",
      "format",
      "oddsNotes",
      "bonusPacksSummary",
      "boxGuarantees",
      "keyPlayers",
      "sources",
    ])
      assert.ok(b[key].length);
    assert.equal(
      b.priceObservedDate,
      laterObserved.has(id)
        ? "2026-12-21"
        : retailers[id]
          ? "2026-12-19"
          : "2026-12-18",
    );
    assert.equal(b.priceSource, retailers[id] ?? "Dave & Adam's Card World");
    assert.ok(b.baseSetSize > 0 && b.totalBaseCards === null);
    assert.ok(
      b.releaseDate === null || Number.isFinite(Date.parse(b.releaseDate)),
    );
    assert.ok(
      [
        "official-odds-sheet",
        "mixed-official-and-guarantee",
        "box-guarantee-derived",
      ].includes(b.oddsProvenance),
    );
    assert.equal(sourceUrls.length, b.sources.length);
    sourceUrls.forEach((url, i) => {
      assert.equal(new URL(url).protocol, "https:");
      assert.equal(b.sources[i].url, url);
      for (const k of ["id", "title", "location", "denominator", "fact"])
        assert.ok(b.sources[i][k].trim());
    });
    const m: Model = b.model,
      g = m.guarantee;
    for (const k of ["name", "sport", "format"] as const)
      assert.equal(m[k], entry[k]);
    for (const s of [m.source, m.version, m.sku, m.setId]) assert.ok(s.trim());
    assert.equal(m.packs, p);
    assert.equal(m.regular.length, c);
    const layout = boxLayout(m);
    assert.deepEqual(
      [b.marketPrice, p, c, layout.length - p],
      expected[id as keyof typeof expected],
    );
    assert.equal(b.totalCards, p * c + 4 * (layout.length - p));
    assert.equal(layout.flatMap((x) => x.slots).length, b.totalCards);
    for (const bonus of m.bonusPacks ?? [])
      assert.equal(bonus.slots.length, bonus.cardsPerPack);
    assert.ok(
      Number.isInteger(g.index) &&
        g.index >= 0 &&
        g.index < c &&
        Number.isInteger(g.count) &&
        g.count >= 0 &&
        g.count <= p &&
        m.slots[g.slot],
    );
    for (const pack of layout) {
      for (const s of pack.slots) assert.ok(m.slots[s]);
      assert.ok(
        pack.slots.filter((s) => s === "Base").length >=
          pack.rules.filter((r) => r.replacement === "replace-base").length +
            Number(pack.source.kind === "regular" && g.count > 0),
      );
      for (const r of pack.rules) {
        assert.ok(
          r.name &&
            m.slots[r.slot] &&
            !m.slots[r.slot].Base &&
            r.probability > 0 &&
            r.probability <= 1,
        );
        assert.ok(["dedicated", "replace-base"].includes(r.replacement));
        const denominator = b.publishedPackOdds[r.slot];
        const guaranteed = b.boxGuarantees.some(
          (h: { slot: string }) => h.slot === r.slot,
        );
        if (!denominator && !guaranteed) {
          // A pooled slot combines the published odds of all its variants.
          const weights = Object.entries(m.slots[r.slot]);
          const rates = weights.map(([v]) => 1 / b.publishedPackOdds[v]);
          const total = rates.reduce((sum, rate) => sum + rate, 0);
          assert.ok(Math.abs(r.probability - total) < 1e-9, r.slot);
          weights.forEach(([v, w], i) =>
            assert.ok(Math.abs(w - rates[i] / total) < 1e-9, v),
          );
          continue;
        }
        assert.equal(
          r.probability,
          denominator
            ? 1 / denominator
            : (b.boxGuarantees.find((h: { slot: string }) => h.slot === r.slot)
                .count - m.regular.filter((s) => s === r.slot).length * p) / p,
        );
      }
    }
    const variants = new Set(m.cards.map((card) => card.parallel));
    for (const expansion of b.parallelExpansions ?? [])
      variants.add(expansion.targetParallel);
    for (const weights of Object.values(m.slots)) {
      assert.ok(
        Math.abs(Object.values(weights).reduce((a, v) => a + v, 0) - 1) < 1e-9,
      );
      for (const [variant, w] of Object.entries(weights))
        assert.ok(w > 0 && variants.has(variant));
    }
    const ids = m.cards.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length);
    const [header, ...rows] = readFileSync(priceTemplate, "utf8")
      .trimEnd()
      .split(/\r?\n/);
    assert.equal(
      header,
      "id,condition,currency,date,source,samples,provenance,price",
    );
    const csvIds = rows.map((r) => r.split(",")[0]).sort();
    assert.deepEqual(csvIds, [...ids].sort());
    for (const row of rows) {
      const [id, cond, cur, date, source, samples, provenance, price] = row.split(",");
      assert.ok(id && cond === "raw" && cur === "USD");
      if (entry.id === "2026-topps-stadium-club-football-hobby") {
        // Card estimates predate the Fanatics box price.
        assert.equal(date, "2026-12-19");
        assert.equal(source, "Modeled estimate");
      } else assert.equal(date, b.priceObservedDate);
      assert.notEqual(source, "TEMPLATE");
      assert.ok(Number(samples) > 0, id + " should have positive comp sample count");
      assert.ok(!/placeholder/i.test(provenance), id + " should have real provenance");
      assert.ok(Number(price) > 0, id + " should have positive real-world market price");
    }
  });
