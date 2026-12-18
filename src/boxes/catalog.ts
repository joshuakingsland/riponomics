import { sportLabels, type Box, type Sport } from "./types";

/** Lookup and grouping helpers over a list of boxes. The first is the default. */
export function createCatalog(
  boxes: readonly Box[],
  demos: readonly Box[] = [],
) {
  if (!boxes.length) throw Error("The catalog needs at least one box");
  if (boxes.some((b) => b.demo) || demos.some((b) => !b.demo))
    throw Error("Register demo boxes separately");
  const all = [...boxes, ...demos];
  const byId = new Map(all.map((b) => [b.id, b]));
  // Saved sessions and batch jobs refer to a box by SKU.
  const bySku = new Map(all.map((b) => [b.model.sku, b]));
  if (byId.size !== all.length) throw Error("Duplicate box ID");
  if (bySku.size !== all.length) throw Error("Duplicate box SKU");
  const inSport = (sport: Sport) => boxes.filter((b) => b.sport === sport);
  return {
    boxes,
    demos,
    all,
    defaultBox: boxes[0],
    /** Throws when nothing has this ID. */
    get(id: string) {
      const box = byId.get(id);
      if (!box) throw Error("Unrecognized box " + id);
      return box;
    },
    /** Throws when nothing has this SKU. */
    bySku(sku: string) {
      const box = bySku.get(sku);
      if (!box) throw Error("Unrecognized SKU");
      return box;
    },
    /** The box for a saved ID or SKU, or the default when it is gone. */
    resolve: (key: string | null | undefined) =>
      byId.get(key ?? "") ?? bySku.get(key ?? "") ?? boxes[0],
    /** Sports with at least one box, in a fixed order. Demos do not count. */
    sports: (Object.keys(sportLabels) as Sport[]).filter(
      (s) => inSport(s).length,
    ),
    inSport,
  };
}
export type Catalog = ReturnType<typeof createCatalog>;
