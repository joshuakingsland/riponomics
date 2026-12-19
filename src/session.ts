import type { Unit } from "./engine";
import { opener } from "./engine";
import { catalog, product, unresolved } from "./model";
import { priceCards, type Costs, type Prices } from "./pricing";
import { priceTable, unpackPrices } from "./priceDiff";
import { bonusStats } from "./stats";
/**
 * Openings kept per box. Older ones leave the session and its totals, so both
 * read the same before and after a refresh.
 */
export const MAX_HISTORY = 150;
export function purchase(
  unit: Unit,
  costs: Costs,
  prices: Prices,
  seed: number,
  model = product,
) {
  const { packs, sources, result } = opener(model, prices, costs, seed)(unit);
  return {
    seed,
    unit,
    costs,
    version: model.version,
    sku: model.sku,
    at: Date.now(),
    prices,
    packs,
    sources,
    result,
  };
}
export type Opening = ReturnType<typeof purchase>;
export type Session = { history: Opening[]; shown: number };
export const empty: Session = { history: [], shown: 0 };
export function add(s: Session, o: Opening) {
  if (s.history[0] && s.shown < s.history[0].result.count) return s;
  return { history: [o, ...s.history].slice(0, MAX_HISTORY), shown: 1 };
}
export function reveal(s: Session, count: number) {
  return { ...s, shown: Math.min(s.shown + count, s.history[0].result.count) };
}
export function totals(history: Opening[]) {
  const sum = {
    gross: 0,
    net: 0,
    spend: 0,
    count: 0,
    missing: 0,
    highest: -1,
    best: null as Opening["result"]["best"],
    bonus: bonusStats(history),
  };
  for (const { result: r } of history) {
    for (const k of ["gross", "net", "spend", "count", "missing"] as const)
      sum[k] += r[k];
    if (r.highest > sum.highest) {
      sum.best = r.best;
      sum.highest = r.highest;
    }
  }
  return sum;
}

/**
 * The same openings sold under the current selling settings of their unit. What
 * was paid, the cards and their prices stay as recorded at the rip.
 */
export function withResale(
  history: Opening[],
  current: Record<Unit, Costs>,
): Opening[] {
  return history.map((o) => {
    const { price, tax, inbound } = o.costs;
    const costs: Costs = { ...current[o.unit], price, tax, inbound };
    if ((Object.keys(costs) as (keyof Costs)[]).every((k) => costs[k] === o.costs[k]))
      return o;
    return { ...o, costs, result: priceCards(o.packs.flat(), o.prices, costs) };
  });
}

/** How priceCards() treated each card: sold singly, below the minimum, unpriced. */
export function saleCounts(history: Opening[]) {
  const counts = { sellable: 0, below: 0, unpriced: 0, unmodeled: 0 };
  for (const { packs, prices, costs } of history)
    for (const card of packs.flat()) {
      const quote = prices[card.id];
      if (quote) counts[quote.cents < costs.minimum ? "below" : "sellable"]++;
      else {
        counts.unpriced++;
        if (card.parallel === unresolved) counts.unmodeled++;
      }
    }
  return counts;
}

// Store seeds, not cards. Each distinct set of costs and prices is kept once,
// with prices as a difference from `defaults`. Ordered cards are rebuilt from
// the seed only when the same model version is still installed.
type Row = [
  seed: number,
  isBox: 0 | 1,
  at: number,
  costs: number,
  prices: number,
];
export function serialize(
  session: Session,
  model = product,
  defaults: Prices = {},
  table = priceTable(defaults),
) {
  const costs: Costs[] = [];
  const costIds = new Map<string, number>();
  const history = session.history
    .slice(0, MAX_HISTORY)
    .map((o): Row => {
      const key = JSON.stringify(o.costs);
      if (!costIds.has(key)) costIds.set(key, costs.push(o.costs) - 1);
      return [
        o.seed,
        o.unit === "box" ? 1 : 0,
        o.at,
        costIds.get(key)!,
        table.index(o.prices),
      ];
    });
  return {
    version: model.version,
    sku: model.sku,
    shown: session.shown,
    costs,
    prices: table.list,
    history,
  };
}
export type SavedSession = ReturnType<typeof serialize>;
type Replay = Pick<Opening, "seed" | "unit" | "at" | "costs" | "prices">;

/** Rebuilds a session by opening every saved seed again. */
export function replay(
  { sku, version, shown }: { sku: string; version: string; shown: number },
  openings: Replay[],
): Session {
  const model = catalog(sku);
  if (version !== model.version) throw Error("Model changed");
  const history = openings
    .slice(0, MAX_HISTORY)
    .map(({ seed, unit, at, costs, prices }) => {
      if (!costs || !prices || !["pack", "box"].includes(unit))
        throw Error("Invalid opening");
      return { ...purchase(unit, costs, prices, seed, model), at };
    });
  if (
    !Number.isInteger(shown) ||
    shown < (history.length ? 1 : 0) ||
    shown > (history[0]?.result.count ?? 0)
  )
    throw Error("Invalid card position");
  return { shown, history };
}
export function restore(
  data: SavedSession,
  defaults: Prices = {},
  prices = data.prices.map((p) => unpackPrices(p, defaults)),
): Session {
  return replay(
    data,
    data.history.map(([seed, isBox, at, costs, price]) => ({
      seed,
      unit: isBox ? "box" : "pack",
      at,
      costs: data.costs[costs],
      prices: prices[price],
    })),
  );
}
