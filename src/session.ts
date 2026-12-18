import type { Unit } from "./engine";
import { opener } from "./engine";
import { catalog, product } from "./model";
import type { Costs, Prices } from "./pricing";
import { bonusStats } from "./stats";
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
  return { history: [o, ...s.history], shown: 1 };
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

// Store one copy of each immutable price snapshot. Rebuild ordered cards from
// the seed only when the same model version is still installed.
export function serialize(session: Session, model = product) {
  const snapshots: Prices[] = [];
  const ids = new Map<Prices, number>();
  const history = session.history.map(({ seed, unit, at, costs, prices }) => {
    if (!ids.has(prices)) {
      ids.set(prices, snapshots.length);
      snapshots.push(prices);
    }
    return { seed, unit, at, costs, snapshot: ids.get(prices)! };
  });
  return {
    version: model.version,
    sku: model.sku,
    shown: session.shown,
    snapshots,
    history,
  };
}
export function restore(data: ReturnType<typeof serialize>): Session {
  const model = catalog(data.sku);
  if (data.version !== model.version) throw Error("Model changed");
  const history = data.history.map(({ seed, unit, costs, at, snapshot }) => {
    if (!data.snapshots[snapshot] || !["pack", "box"].includes(unit))
      throw Error("Invalid opening");
    return {
      ...purchase(unit, costs, data.snapshots[snapshot], seed, model),
      at,
    };
  });
  if (
    !Number.isInteger(data.shown) ||
    data.shown < (history.length ? 1 : 0) ||
    data.shown > (history[0]?.result.count ?? 0)
  )
    throw Error("Invalid card position");
  return { shown: data.shown, history };
}
