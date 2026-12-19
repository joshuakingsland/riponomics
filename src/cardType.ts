// The card type shown to users. `card.parallel` is the pool the engine draws
// from, and for some slots it only names the slot, so never display it directly.
import { unresolved, type Box, type Card } from "./boxes";

/** Made only of words for a kind of card, such as "Autograph or relic". */
const catchAll =
  /^(?:(?:autographs?|relics?|rip|printing plates?|inserts?|parallels?|or)\b[\s,]*)+$/i;
/** Subsets that name a group of cards and not a type. */
const generic = /^(?:|base|base set|hit|insert|parallel)$/i;
const signed = /\bauto|\bsign/i;

/**
 * Specific type of a card. The subset wins when the parallel is "Base" or a
 * catch-all slot name. Any other parallel already names the type, usually with
 * a color the subset lacks ("Prospect Gold Refractor /50" is in the subset
 * "Chrome Prospects"), so it stays.
 */
export function cardTypeLabel({
  parallel,
  subset,
}: Pick<Card, "parallel" | "subset">) {
  if (parallel === unresolved) return "Unmodeled hit";
  if (generic.test(subset)) return parallel;
  if (parallel === "Base") return subset;
  // Dynasty: "Dynasty Autograph Patch Silver", like its "... Design B Silver".
  if (/^(silver|gold)$/i.test(parallel) && signed.test(subset))
    return subset + " " + parallel;
  if (!catchAll.test(parallel)) return parallel;
  // Keep "Autograph" when the subset would hide that the card is signed.
  return /^autographs?$/i.test(parallel) && !signed.test(subset)
    ? parallel
    : subset;
}

const printed = / ?\/ ?(\d+)$/;

/** Print run, only when the checklist or the parallel's name states one. */
export function printRun(box: Pick<Box, "artwork">, card: Card): number | null {
  if (card.serial) return card.serial;
  const named = printed.exec(card.parallel);
  if (named) return Number(named[1]);
  return card.parallel === "Gold" ? (box.artwork.goldSerial ?? null) : null;
}

/** Type without its print run, for layouts that show the run separately. */
export const cardTypeName = (card: Card) =>
  cardTypeLabel(card).replace(printed, "");

/** Type with its print run once, such as "Gold /2026". */
export function cardTypeWithRun(box: Pick<Box, "artwork">, card: Card) {
  const run = printRun(box, card);
  return cardTypeName(card) + (run ? " /" + run : "");
}

// A single stats or chase key can cover several print runs.
const groupLabels = new WeakMap<Box, Map<string, string>>();
export function cardGroupLabel(box: Box, key: string) {
  let labels = groupLabels.get(box);
  if (!labels) {
    const groups = new Map<string, Set<number | null>>();
    for (const card of box.knownCards) {
      const type = cardTypeLabel(card);
      const runs = groups.get(type) ?? new Set<number | null>();
      runs.add(printRun(box, card));
      groups.set(type, runs);
    }
    labels = new Map();
    for (const [type, runs] of groups) {
      const suffixes = [...runs]
        .filter((run) => run !== null)
        .sort((a, b) => a - b)
        .map((run) => "/" + run);
      if (!suffixes.length) continue;
      if (runs.has(null)) suffixes.unshift("unnumbered");
      labels.set(type, type.replace(printed, "") + " " + suffixes.join(", "));
    }
    groupLabels.set(box, labels);
  }
  return labels.get(key) ?? key;
}
