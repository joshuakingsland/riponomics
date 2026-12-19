import {
  defaultBox,
  unresolved,
  type ArtworkSample,
  type Box,
  type Card,
} from "./boxes";
import { cardTypeWithRun, cardTypeName } from "./cardType";

type Rates = Box["rateIndex"];
export type VariantKind = "parallel" | "insert" | "autograph" | "relic";
/** Frame style for a simulated variant. */
export type Finish =
  | "rainbow"
  | "gold"
  | "royal"
  | "foilboard"
  | "independence"
  | "color"
  | Exclude<VariantKind, "parallel">;
export type Artwork =
  | { kind: "exact"; src: string; landscape: boolean; alt: string }
  | {
      kind: "simulated";
      src: string;
      landscape: boolean;
      alt: string;
      variant: VariantKind;
      label: string;
      finish: Finish;
      /** Print run shown on the frame, when known. */
      serial: number | null;
      /** Number of the base card whose image is shown. */
      baseNumber: string;
    }
  | { kind: "svg" };

export const artworkSrc = (
  s: Pick<ArtworkSample, "id" | "ext">,
  path = defaultBox.artwork.path,
) => path + encodeURIComponent(s.id) + "." + s.ext;

const normalize = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const isKind = (finish: Finish): finish is Exclude<VariantKind, "parallel"> =>
  finish === "insert" || finish === "autograph" || finish === "relic";

export function variantKind(
  name: string,
  rates: Rates = defaultBox.rateIndex,
): VariantKind {
  const group = rates.get(name)?.group;
  if (group === "Parallel") return "parallel";
  if (group === "Insert") return "insert";
  if (/\bauto(graph)?s?\b/i.test(name)) return "autograph";
  if (group === "Hit" || /relic|material|swatch/i.test(name)) return "relic";
  return /foil|holo|refractor/i.test(name) ? "parallel" : "insert";
}

export function variantFinish(
  name: string,
  rates: Rates = defaultBox.rateIndex,
): Finish {
  const kind = variantKind(name, rates);
  if (kind === "autograph" || kind === "relic") return kind;
  // Names of known parallels decide the frame even before odds are published.
  if (/independence day/i.test(name)) return "independence";
  if (/foilboard/i.test(name)) return "foilboard";
  if (/^royal blue\b/i.test(name)) return "royal";
  if (/^gold( ?\/ ?\d+)?$/i.test(name)) return "gold";
  if (kind !== "parallel") return kind;
  return /rainbow|holo|foil|refractor/i.test(name) ? "rainbow" : "color";
}

export function createArtworkLookup(
  samples: readonly ArtworkSample[],
  box: Pick<Box, "artwork" | "rateIndex" | "knownCards"> = defaultBox,
) {
  const src = (s: ArtworkSample) => artworkSrc(s, box.artwork.path);
  // Base sample IDs look like "<set>-Base-<number>". The set prefix is part of
  // every key so one product never borrows another product's pictures.
  const exact = new Map(samples.map((s) => [s.id, s]));
  // Only these named subsets supply photos, and only to their own parallels.
  const subsetPrefixes = new Map([
    ["Chrome Prospects", "Prospect "],
    ["Chrome Base Cards", "Chrome Base Cards "],
  ]);
  const subsetBases = new Map<string, ArtworkSample>();
  for (const card of box.knownCards) {
    if (card.parallel !== card.subset || !subsetPrefixes.has(card.subset))
      continue;
    const sample = exact.get(card.id);
    if (sample && normalize(sample.player) === normalize(card.player))
      subsetBases.set(card.id, sample);
  }
  const baseIds = new Set(
    box.knownCards.filter((c) => c.parallel === "Base").map((c) => c.id),
  );
  const sets = new Set<string>();
  const byNumber = new Map<string, { sample: ArtworkSample; number: string }>();
  const byPlayer = new Map<string, { sample: ArtworkSample; number: string }>();
  for (const sample of samples) {
    // Dataset boxes use their hyphenated box ID as the set. Those samples must
    // also be listed base cards: "<set>-Base-Prizm-1" is a parallel.
    const match =
      /^([^-]+)-Base-(.+)$/.exec(sample.id) ??
      (baseIds.has(sample.id) ? /^(.+?)-base-(.+)$/i.exec(sample.id) : null);
    if (!match) continue;
    const [, set, number] = match;
    sets.add(set);
    const entry = { sample, number };
    byNumber.set(set + "|" + number, entry);
    const player = set + "|" + normalize(sample.player);
    if (!byPlayer.has(player)) byPlayer.set(player, entry);
  }
  function findBase(card: Card) {
    const prefix = subsetPrefixes.get(card.subset);
    if (prefix && card.parallel.startsWith(prefix)) {
      const marker = "-" + prefix.replaceAll(" ", "-");
      const start = card.id.indexOf(marker);
      if (start > 0) {
        const set = card.id.slice(0, start);
        const subset = card.subset.replaceAll(" ", "-");
        const sample = subsetBases.get(`${set}-${subset}-${card.number}`);
        if (sample && normalize(sample.player) === normalize(card.player))
          return { sample, number: card.number };
      }
    }
    const set = [...sets].find((s) => card.id.startsWith(s + "-"));
    if (!set) return undefined;
    const player = normalize(card.player);
    const numbered = byNumber.get(set + "|" + card.number);
    // Insert numbering can overlap base numbering, so the subject must agree.
    if (numbered && normalize(numbered.sample.player) === player)
      return numbered;
    return byPlayer.get(set + "|" + player);
  }
  return function resolve(card: Card): Artwork {
    const own = exact.get(card.id);
    if (own)
      return {
        kind: "exact",
        src: src(own),
        landscape: own.landscape,
        alt: `${card.player} #${card.number} · ${cardTypeWithRun(box, card)}`,
      };
    if (
      card.parallel === "Base" ||
      subsetPrefixes.has(card.parallel) ||
      card.parallel === unresolved
    )
      return { kind: "svg" };
    const base = findBase(card);
    if (!base) return { kind: "svg" };
    const finish = variantFinish(card.parallel, box.rateIndex);
    const printed = / ?\/ ?(\d+)$/.exec(card.parallel);
    return {
      kind: "simulated",
      src: src(base.sample),
      landscape: base.sample.landscape,
      alt: `Simulated ${card.player} #${card.number} · ${cardTypeWithRun(box, card)}, shown with base card #${base.number} artwork`,
      // A named parallel finish is never an insert, whatever the rate table has.
      variant: isKind(finish) ? finish : "parallel",
      label: cardTypeName(card),
      finish,
      serial:
        card.serial ??
        (printed
          ? Number(printed[1])
          : finish === "gold"
            ? (box.artwork.goldSerial ?? null)
            : null),
      baseNumber: base.number,
    };
  };
}

const lookups = new WeakMap<Box, ReturnType<typeof createArtworkLookup>>();
/** The artwork lookup for one box, built on first use. */
export function artworkFor(box: Box) {
  let lookup = lookups.get(box);
  if (!lookup) {
    lookup = createArtworkLookup(box.artwork.samples, box);
    lookups.set(box, lookup);
  }
  return lookup;
}
export const artworkSamples: readonly ArtworkSample[] =
  defaultBox.artwork.samples;
export const resolveArtwork = artworkFor(defaultBox);

/** Counts how each card in a checklist is drawn, using the live lookup rules. */
export function artworkCoverage(
  cards: readonly Card[],
  resolve: (card: Card) => Artwork = resolveArtwork,
) {
  const count = () => ({ total: 0, exact: 0, simulated: 0, svg: 0 });
  const base = count(),
    variants = count();
  for (const card of cards) {
    if (card.parallel === unresolved) continue;
    const group = card.parallel === "Base" ? base : variants;
    group.total++;
    group[resolve(card).kind]++;
  }
  return { base, variants };
}
