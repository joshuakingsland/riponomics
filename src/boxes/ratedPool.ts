import { unresolved, type Card, type Rate } from "./types";

/** Checklist sections, each mapping card number to [player, team, detail?]. */
export type Checklist = Record<string, Record<string, string[]>>;

/** `subset` of ordinary base cards built by ratedPool(). */
export const baseSubset = "Base set";

/**
 * Builds the card pool and slot odds for the usual case: a checklist plus
 * published 1:N pack rates.
 * - Parallels and inserts share `featureSlots` positions per pack, which
 *   otherwise hold a base card ("Feature").
 * - Hits share the box's guaranteed hits ("Hit"). Any share the rates leave
 *   over becomes an unidentified `unresolved` card.
 */
export function ratedPool({
  setId,
  checklist,
  baseSection,
  rates,
  packsPerBox,
  guaranteedHits = 1,
  featureSlots = 1,
}: {
  setId: string;
  checklist: Checklist;
  baseSection: string;
  rates: readonly Rate[];
  packsPerBox: number;
  guaranteedHits?: number;
  featureSlots?: number;
}) {
  const cards: Card[] = [];
  const feature: Record<string, number> = {},
    hit: Record<string, number> = {};
  function include(
    variant: string,
    group: string,
    section: string,
    serial: number | null = null,
  ) {
    const rows = checklist[section];
    if (!rows) throw Error("Unknown checklist section " + section);
    for (const [number, [player, team, detail]] of Object.entries(rows))
      cards.push({
        id: setId + "-" + variant.replaceAll(" ", "-") + "-" + number,
        number,
        player,
        team,
        subset: detail || group,
        parallel: variant,
        serial,
      });
  }
  include("Base", baseSubset, baseSection);
  for (const row of rates) {
    include(row.name, row.group, row.checklist ?? baseSection, row.serial);
    // A named guaranteed hit is spread over the box's hit slots. Giving it
    // packs/N of them preserves its published per-pack marginal.
    if (row.group === "Hit")
      hit[row.name] = packsPerBox / row.denominator / guaranteedHits;
    else feature[row.name] = 1 / row.denominator / featureSlots;
  }
  const remaining = (w: Record<string, number>) =>
    1 - Object.values(w).reduce((a, b) => a + b, 0);
  feature.Base = remaining(feature);
  if (feature.Base <= 0)
    throw Error("Parallel and insert rates exceed the feature slots");
  const slots: Record<string, Record<string, number>> = {
    Base: { Base: 1 },
    Feature: feature,
  };
  if (guaranteedHits > 0) {
    const rest = remaining(hit);
    if (rest < -1e-12) throw Error("Hit rates exceed the guaranteed hits");
    if (rest > 1e-12) {
      hit[unresolved] = rest;
      cards.push({
        id: setId + "-unknown",
        player: "Autograph or relic",
        team: "Subject unknown",
        parallel: unresolved,
        subset: "Unmodeled hit",
        number: "—",
        serial: null,
      });
    }
    slots.Hit = hit;
  } else if (Object.keys(hit).length)
    throw Error("Hit rates need guaranteedHits");
  return { cardPool: cards, slots };
}
