import file from "../data/artwork.json";
import { type Card, rateIndex, unresolved } from "./model";

export type ArtworkSample = {
  id: string;
  player: string;
  ext: string;
  landscape: boolean;
};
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

export const artworkSrc = (s: Pick<ArtworkSample, "id" | "ext">) =>
  "/card-art/" + encodeURIComponent(s.id) + "." + s.ext;

const normalize = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const isKind = (finish: Finish): finish is Exclude<VariantKind, "parallel"> =>
  finish === "insert" || finish === "autograph" || finish === "relic";

export function variantKind(name: string): VariantKind {
  const group = rateIndex.get(name)?.group;
  if (group === "Parallel") return "parallel";
  if (group === "Insert") return "insert";
  if (/\bauto(graph)?s?\b/i.test(name)) return "autograph";
  if (group === "Hit" || /relic|material|swatch/i.test(name)) return "relic";
  return /foil|holo|refractor/i.test(name) ? "parallel" : "insert";
}

export function variantFinish(name: string): Finish {
  const kind = variantKind(name);
  if (kind === "autograph" || kind === "relic") return kind;
  // Names of known parallels decide the frame even before odds are published.
  if (/independence day/i.test(name)) return "independence";
  if (/foilboard/i.test(name)) return "foilboard";
  if (/^royal blue\b/i.test(name)) return "royal";
  if (/^gold( ?\/ ?\d+)?$/i.test(name)) return "gold";
  if (kind !== "parallel") return kind;
  return /rainbow|holo|foil|refractor/i.test(name) ? "rainbow" : "color";
}

export function createArtworkLookup(samples: readonly ArtworkSample[]) {
  // Base sample IDs look like "<set>-Base-<number>". The set prefix is part of
  // every key so one product never borrows another product's pictures.
  const exact = new Map(samples.map((s) => [s.id, s]));
  const byNumber = new Map<string, { sample: ArtworkSample; number: string }>();
  const byPlayer = new Map<string, { sample: ArtworkSample; number: string }>();
  for (const sample of samples) {
    const match = /^([^-]+)-Base-(.+)$/.exec(sample.id);
    if (!match) continue;
    const [, set, number] = match;
    const entry = { sample, number };
    byNumber.set(set + "|" + number, entry);
    const player = set + "|" + normalize(sample.player);
    if (!byPlayer.has(player)) byPlayer.set(player, entry);
  }
  function findBase(card: Card) {
    const set = card.id.split("-")[0];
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
        src: artworkSrc(own),
        landscape: own.landscape,
        alt: `${card.player} #${card.number} · ${card.parallel}`,
      };
    if (card.parallel === "Base" || card.parallel === unresolved)
      return { kind: "svg" };
    const base = findBase(card);
    if (!base) return { kind: "svg" };
    const finish = variantFinish(card.parallel);
    const printed = /^(.*?) ?\/ ?(\d+)$/.exec(card.parallel);
    return {
      kind: "simulated",
      src: artworkSrc(base.sample),
      landscape: base.sample.landscape,
      alt: `Simulated ${card.player} #${card.number} · ${card.parallel}, shown with base card #${base.number} artwork`,
      // A named parallel finish is never an insert, whatever the rate table has.
      variant: isKind(finish) ? finish : "parallel",
      label: printed?.[1] ?? card.parallel,
      finish,
      // Topps numbers the flagship Gold parallel to the year.
      serial:
        card.serial ??
        (printed ? Number(printed[2]) : finish === "gold" ? 2026 : null),
      baseNumber: base.number,
    };
  };
}

export const artworkSamples: readonly ArtworkSample[] = file.samples;
export const resolveArtwork = createArtworkLookup(artworkSamples);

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
