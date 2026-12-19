import { cardGroupLabel, cardTypeLabel } from "./cardType";
import type { Box } from "./boxes";
import { opener } from "./engine";
import { product, hobby, type Card, type PackSource } from "./model";
import { type Prices, type Costs, total, settings } from "./pricing";
export type Job = {
  sku?: string;
  prices: Prices;
  costs: Costs;
  seed: number;
  n: 1000 | 10000;
};
/** Bonus-pack results across one or more openings. A hit is any non-base card. */
export type BonusStats = {
  openings: number;
  /** Openings with at least one bonus-pack hit. */
  withHit: number;
  packs: number;
  cards: number;
  hits: number;
  priced: number;
  /** Known value of priced bonus cards, in cents. */
  gross: number;
  /** Hits by displayed card type. */
  variants: Record<string, number>;
};
type Opened = { packs: Card[][]; sources: PackSource[]; prices: Prices };
export const emptyBonus = (): BonusStats => ({
  openings: 0,
  withHit: 0,
  packs: 0,
  cards: 0,
  hits: 0,
  priced: 0,
  gross: 0,
  variants: {},
});
function addBonus(stats: BonusStats, { packs, sources, prices }: Opened) {
  const before = stats.hits;
  stats.openings++;
  packs.forEach((pack, i) => {
    if (sources[i].kind !== "bonus") return;
    stats.packs++;
    stats.cards += pack.length;
    for (const card of pack) {
      const quote = prices[card.id];
      if (quote) {
        stats.priced++;
        stats.gross += quote.cents;
      }
      if (card.parallel === "Base") continue;
      stats.hits++;
      const type = cardTypeLabel(card);
      stats.variants[type] = (stats.variants[type] ?? 0) + 1;
    }
  });
  if (stats.hits > before) stats.withHit++;
}
export function bonusStats(openings: readonly Opened[]) {
  const stats = emptyBonus();
  for (const opening of openings) addBonus(stats, opening);
  return stats;
}
/** Variant counts, most frequent first. */
export const bonusVariants = (stats: BonusStats) =>
  Object.entries(stats.variants).sort(
    ([a, x], [b, y]) => y - x || a.localeCompare(b),
  );
export const plural = (n: number, word: string) =>
  n.toLocaleString("en-US") + " " + word + (n === 1 ? "" : "s");
/** Box contents, such as "20 packs × 12 cards" or "1 pack × 1 card". */
export const packLayout = (box: { packsPerBox: number; cardsPerPack: number }) =>
  plural(box.packsPerBox, "pack") + " × " + plural(box.cardsPerPack, "card");
/** One-line summary, or an empty string when no bonus pack was opened. */
export function bonusText(stats: BonusStats, box?: Box) {
  if (!stats.packs) return "";
  return (
    [
      plural(stats.packs, "bonus pack"),
      plural(stats.cards, "card"),
      plural(stats.hits, "hit"),
    ].join(" · ") +
    (stats.hits
      ? ": " +
        bonusVariants(stats)
          .map(
            ([name, n]) =>
              n.toLocaleString("en-US") +
              " " +
              (box ? cardGroupLabel(box, name) : name),
          )
          .join(", ")
      : "")
  );
}
export function summarize(input: number[], cost: number, complete: boolean) {
  const values = [...input].sort((a, b) => a - b),
    n = values.length;
  if (!n || values.some((x) => !Number.isSafeInteger(x)))
    throw Error("Invalid sample");
  const q = (p: number) => values[Math.ceil(n * p) - 1];
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const p = values.filter((x) => x >= cost).length / n;
  const z = 1.96,
    denom = 1 + (z * z) / n,
    mid = (p + (z * z) / (2 * n)) / denom;
  const half =
    (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  const min = Math.min(values[0], 0),
    max = Math.max(cost, 1, values[n - 1]);
  const bins = Array<number>(24).fill(0);
  for (const x of values)
    bins[Math.min(23, Math.floor(((x - min) * 24) / (max - min)))]++;
  return {
    n,
    min,
    max,
    bins,
    p10: q(0.1),
    median: Math.round(
      (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2,
    ),
    p90: q(0.9),
    mean: Math.round(mean),
    se: Math.ceil(
      Math.sqrt(
        values.reduce((s, v) => s + (v - mean) ** 2, 0) /
          (n * Math.max(1, n - 1)),
      ),
    ),
    rate: complete
      ? { p, lo: Math.max(0, mid - half), hi: Math.min(1, mid + half) }
      : null,
    sparse: Math.min(n * p, n * (1 - p)) < 20,
    skew:
      mean > 0 &&
      values.slice(-Math.ceil(n * 0.01)).reduce((a, b) => a + b, 0) >
        mean * n * 0.2,
  };
}
export type Summary = ReturnType<typeof runBatch>;
export function runBatch(
  job: Job,
  progress?: (n: number) => void,
  model = product,
) {
  const { seed, prices, costs, n } = job;
  if (n !== 1000 && n !== 10000) throw Error("Invalid batch size");
  const open = opener(model, prices, settings.parse(costs), seed);
  const net = [];
  const bonus = emptyBonus();
  for (let i = 1; i <= n; i++) {
    const { packs, sources, result } = open("box");
    net.push(result.net);
    addBonus(bonus, { packs, sources, prices });
    if (i % (n / 50) === 0) progress?.(i);
  }
  return {
    ...summarize(
      net,
      total(costs),
      model.cards.every((c) => !!prices[c.id]),
    ),
    bonus,
  };
}

export function hobbyBatch(
  job: Job,
  progress?: (n: number) => void,
  model = hobby,
) {
  const { seed, n } = job;
  if (n !== 1000 && n !== 10000) throw Error("Invalid trial count");
  const open = opener(model, {}, settings.parse(job.costs), seed);
  const counts: Record<string, number> = {};
  const bonus = emptyBonus();
  for (const card of model.cards)
    if (card.parallel !== "Base") counts[cardTypeLabel(card)] = 0;
  for (let i = 1; i <= n; i++) {
    const seen = new Set<string>();
    const { packs, sources } = open("box");
    addBonus(bonus, { packs, sources, prices: {} });
    for (const pack of packs)
      for (const c of pack) if (c.parallel !== "Base") seen.add(cardTypeLabel(c));
    for (const name of seen) counts[name]++;
    if (i % (n / 50) === 0) progress?.(i);
  }
  return { counts, bonus };
}
export type HobbySummary = ReturnType<typeof hobbyBatch>;
