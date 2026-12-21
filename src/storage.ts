// What the simulator keeps in localStorage. Every box shares one browser quota
// of about 5 MB, so default prices and opened cards are never written: prices
// are stored as edits and cards are rebuilt from their seed.
import type { Box } from "./boxes";
import type { Unit } from "./engine";
import { priceTable, unpackPrices } from "./priceDiff";
import { type Costs, type Prices, defaultCosts, settings } from "./pricing";
import {
  empty,
  replay,
  restore,
  serialize,
  type SavedSession,
  type Session,
} from "./session";

export type Store = {
  session: Session;
  prices: Prices;
  pack: Costs;
  box: Costs;
  motion: boolean;
  unit: Unit;
};
type SavedStore = Pick<Store, "pack" | "box" | "motion" | "unit"> & {
  v: 2;
  /** Index into session.prices. */
  prices: number;
  session: SavedSession;
};
/** Versions before 2 wrote complete price maps. */
type LegacyStore = Partial<Omit<Store, "session">> & {
  session?: {
    version: string;
    sku: string;
    shown: number;
    snapshots: Prices[];
    history: {
      seed: number;
      unit: Unit;
      at: number;
      costs: Costs;
      snapshot: number;
    }[];
  };
};

const root = "riponomics/";
const isLegacy = (text: string) =>
  !text.startsWith('{"v":') && text.includes('"prices":{');
export const storeKey = ({ model }: Box) =>
  root + model.sku + "/" + model.version;

export function freshStore(prices: Prices, { startingPrices }: Box): Store {
  return {
    session: empty,
    prices,
    pack: { ...defaultCosts, price: startingPrices.pack },
    box: { ...defaultCosts, price: startingPrices.box },
    motion: false,
    unit: "box",
  };
}

export function encodeStore(db: Store, box: Box, defaults: Prices) {
  const table = priceTable(defaults);
  const saved: SavedStore = {
    v: 2,
    unit: db.unit,
    motion: db.motion,
    pack: db.pack,
    box: db.box,
    prices: table.index(db.prices),
    session: serialize(db.session, box.model, defaults, table),
  };
  return JSON.stringify(saved);
}

/**
 * Old saves do not say whether prices were edited. An import replaced the whole
 * map, so one that prices every card and only names the default source is an
 * earlier copy of the defaults. Those follow the current defaults instead.
 * Price templates name that source too. Most leave out some cards, but a full
 * one is told apart by its dates: an earlier copy is never newer than the
 * current defaults, so newer quotes were imported.
 */
function dropDefaults(prices: Prices, defaults: Prices) {
  const quotes = Object.values(defaults);
  const sources = new Set(quotes.map((q) => q.source));
  const newest = quotes.reduce((max, q) => (q.date > max ? q.date : max), "");
  return sources.size > 0 &&
    Object.keys(defaults).every((id) => prices[id]) &&
    Object.values(prices).every((q) => sources.has(q.source) && q.date <= newest)
    ? defaults
    : prices;
}

/** Reads any saved format. Parts that no longer make sense are reset. */
export function decodeStore(text: string, box: Box, defaults: Prices): Store {
  const fresh = freshStore(defaults, box);
  const attempt = <T>(read: () => T, fallback: T) => {
    try {
      return read();
    } catch {
      return fallback;
    }
  };
  const data = attempt<SavedStore | LegacyStore | null>(
    () => JSON.parse(text),
    null,
  );
  if (!data || typeof data !== "object") return fresh;
  const common = {
    pack: attempt(() => settings.parse(data.pack), fresh.pack),
    box: attempt(() => settings.parse(data.box), fresh.box),
    motion: data.motion === true,
    unit: data.unit === "pack" ? ("pack" as const) : ("box" as const),
  };
  if ("v" in data) {
    const { session: saved } = data;
    const list = attempt(
      () => saved.prices.map((p) => unpackPrices(p, defaults)),
      null,
    );
    return {
      ...common,
      prices: list?.[data.prices] ?? defaults,
      session:
        list && saved.sku === box.model.sku
          ? attempt(() => restore(saved, defaults, list), empty)
          : empty,
    };
  }
  const { session: saved, prices } = data;
  return {
    ...common,
    prices:
      prices && Object.keys(prices).length
        ? attempt(() => dropDefaults(prices, defaults), defaults)
        : defaults,
    session:
      saved?.sku === box.model.sku
        ? attempt(() => {
            const list = saved.snapshots.map((p) => dropDefaults(p, defaults));
            return replay(
              saved,
              saved.history.map((o) => ({ ...o, prices: list[o.snapshot] })),
            );
          }, empty)
        : empty,
  };
}

/**
 * Shrinks saves from versions that wrote full price maps, for every box at
 * once, because any of them can fill the shared quota. Saves for a model that
 * is no longer installed could not be opened, so old ones are removed.
 */
export function compactStorage(
  storage: Storage,
  boxes: readonly Box[],
  defaultsFor: (box: Box) => Prices,
) {
  const byKey = new Map(boxes.map((b) => [storeKey(b), b]));
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i));
  for (const key of keys) {
    if (!key?.startsWith(root)) continue;
    const text = storage.getItem(key);
    if (!text || !isLegacy(text)) continue;
    const box = byKey.get(key);
    // Remove first: a full quota can refuse even a smaller replacement.
    storage.removeItem(key);
    if (!box) continue;
    const defaults = defaultsFor(box);
    try {
      storage.setItem(
        key,
        encodeStore(decodeStore(text, box, defaults), box, defaults),
      );
    } catch {
      // Other boxes may still free enough space for the next save.
    }
  }
}
