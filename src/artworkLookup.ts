import file from "../data/artwork.json";
import { type Card, rateIndex, unresolved } from "./model";

export type ArtworkSample = {
  id: string;
  player: string;
  ext: string;
  landscape: boolean;
};
export type VariantKind = "parallel" | "insert" | "autograph" | "relic";
export type Artwork =
  | { kind: "exact"; src: string; landscape: boolean; alt: string }
  | {
      kind: "simulated";
      src: string;
      landscape: boolean;
      alt: string;
      variant: VariantKind;
      label: string;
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

export function variantKind(name: string): VariantKind {
  const group = rateIndex.get(name)?.group;
  if (group === "Parallel") return "parallel";
  if (group === "Insert") return "insert";
  if (/\bauto(graph)?s?\b/i.test(name)) return "autograph";
  if (group === "Hit" || /relic|material|swatch/i.test(name)) return "relic";
  return /foil|holo|refractor/i.test(name) ? "parallel" : "insert";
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
    return {
      kind: "simulated",
      src: artworkSrc(base.sample),
      landscape: base.sample.landscape,
      alt: `Simulated ${card.player} #${card.number} · ${card.parallel}, shown with base card #${base.number} artwork`,
      variant: variantKind(card.parallel),
      label: card.parallel,
      baseNumber: base.number,
    };
  };
}

export const artworkSamples: readonly ArtworkSample[] = file.samples;
export const resolveArtwork = createArtworkLookup(artworkSamples);
