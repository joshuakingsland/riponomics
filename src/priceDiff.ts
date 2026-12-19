// Compact form of a price map for storage. A box can have over 13,000 default
// quotes, so only the differences from those defaults are kept.
import type { Prices, Quote } from "./pricing";

/** Date, source and provenance are indexes into `text`. */
type Row = [
  id: string,
  cents: number,
  samples: number,
  date: number,
  source: number,
  provenance: number,
];
export type SavedPrices = {
  /** What the rows apply to: the box defaults, or an empty map. */
  base: "default" | "none";
  /** Default quotes the user removed. */
  drop?: string[];
  text?: string[];
  set?: Row[];
};

const same = (a: Quote | undefined, b: Quote) =>
  !!a &&
  (a === b ||
    (a.cents === b.cents &&
      a.samples === b.samples &&
      a.date === b.date &&
      a.source === b.source &&
      a.provenance === b.provenance));

export function packPrices(prices: Prices, defaults: Prices): SavedPrices {
  if (prices === defaults) return { base: "default" };
  const all = Object.entries(prices);
  const changed = all.filter(([id, quote]) => !same(defaults[id], quote));
  const drop = Object.keys(defaults).filter((id) => !prices[id]);
  // An imported CSV replaces every price, so a short file is stored whole
  // instead of as thousands of removals.
  const diff = changed.length + drop.length < all.length || !all.length;
  if (diff && !changed.length && !drop.length) return { base: "default" };
  const rows = diff && all.length ? changed : all;
  const text: string[] = [];
  const ids = new Map<string, number>();
  const ref = (s: string) => {
    if (!ids.has(s)) ids.set(s, text.push(s) - 1);
    return ids.get(s)!;
  };
  const set = rows.map(([id, q]): Row => [
    id,
    q.cents,
    q.samples,
    ref(q.date),
    ref(q.source),
    ref(q.provenance),
  ]);
  return diff && all.length
    ? { base: "default", drop, text, set }
    : { base: "none", text, set };
}

/** Returns `defaults` itself when nothing was edited. */
export function unpackPrices(saved: SavedPrices, defaults: Prices): Prices {
  const { base, drop = [], text = [], set = [] } = saved;
  if (base !== "default" && base !== "none") throw Error("Invalid prices");
  if (base === "default" && !drop.length && !set.length) return defaults;
  const prices: Prices = base === "default" ? { ...defaults } : {};
  for (const id of drop) delete prices[id];
  for (const [id, cents, samples, date, source, provenance] of set) {
    const quote = {
      cents,
      date: text[date],
      source: text[source],
      samples,
      provenance: text[provenance],
    };
    if (
      !Number.isSafeInteger(cents) ||
      !Number.isSafeInteger(samples) ||
      [quote.date, quote.source, quote.provenance].some(
        (s) => typeof s !== "string",
      )
    )
      throw Error("Invalid prices");
    prices[id] = quote;
  }
  return prices;
}

/** Stores each distinct price map once. Maps are immutable, so identity works. */
export function priceTable(defaults: Prices) {
  const list: SavedPrices[] = [];
  const ids = new Map<Prices, number>();
  return {
    list,
    index(prices: Prices) {
      let id = ids.get(prices);
      if (id === undefined) {
        id = list.push(packPrices(prices, defaults)) - 1;
        ids.set(prices, id);
      }
      return id;
    },
  };
}
