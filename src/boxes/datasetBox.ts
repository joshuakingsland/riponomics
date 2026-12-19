import boxArtwork from "../../data/box-artwork.json";
import { z } from "zod";
import {
  defineBox,
  oddsEvidence,
  sourceSchema,
  sportLabels,
  validateModel,
  type BoxDefinition,
  type Card,
  type Model,
  type Sport,
  type VariantGroup,
} from "./types";

const str = z.string().trim().min(1);
/** Gives every card of one variant a counterpart in another variant. */
const parallelExpansion = z.strictObject({
  sourceParallel: str,
  targetParallel: str,
  idPrefix: str,
  serial: z.int().positive().optional(),
  /** Inclusive limits on the first integer in the card number. */
  numberMin: z.int().positive().optional(),
  numberMax: z.int().positive().optional(),
  defaultUsd: z.number().positive(),
  defaultSamples: z.int().positive(),
  defaultProvenance: str,
});
type ParallelExpansion = z.infer<typeof parallelExpansion>;
/** Shape of data/boxes/<id>.json. Strict, so no new field goes unnoticed. */
const datasetSchema = z.strictObject({
  id: str,
  name: str,
  sport: str,
  format: str,
  marketPrice: z.number().positive(),
  packsPerBox: z.int().positive(),
  cardsPerPack: z.int().positive(),
  bonusPacksSummary: str,
  oddsProvenance: oddsEvidence.provenance,
  priceObservedDate: z.iso.date(),
  priceSource: str,
  baseSetSize: z.int().positive(),
  totalBaseCards: z.null(),
  totalCards: z.int().positive(),
  releaseDate: z.iso.date().nullable(),
  oddsNotes: str,
  boxGuarantees: oddsEvidence.guarantees.min(1),
  publishedPackOdds: z.record(str, z.number().min(1)),
  keyPlayers: z.array(z.strictObject({ name: str, notes: str })),
  sources: z.array(sourceSchema.required()).min(1),
  parallelExpansions: z.array(parallelExpansion).optional(),
  model: z.unknown(),
});

/** Cards the expansions add. Cards already listed in the model always win. */
function expandParallels(m: Model, specs: readonly ParallelExpansion[]) {
  const key = (parallel: string, number: string) => parallel + "|" + number;
  const existing = new Set(m.cards.map((c) => key(c.parallel, c.number)));
  const added: Card[] = [];
  for (const spec of specs) {
    const { numberMin = 0, numberMax = Infinity } = spec;
    const limited =
      spec.numberMin !== undefined || spec.numberMax !== undefined;
    const sources = m.cards.filter((c) => {
      if (c.parallel !== spec.sourceParallel) return false;
      if (!limited) return true;
      const digits = /\d+/.exec(c.number);
      if (!digits) return false;
      const n = Number(digits[0]);
      return n >= numberMin && n <= numberMax;
    });
    if (!sources.length)
      throw Error(
        `No ${spec.sourceParallel} cards to expand into ${spec.targetParallel}`,
      );
    for (const c of sources) {
      const id = key(spec.targetParallel, c.number);
      if (existing.has(id)) continue;
      existing.add(id);
      added.push({
        ...c,
        id: spec.idPrefix + c.number,
        parallel: spec.targetParallel,
        serial: spec.serial ?? null,
      });
    }
  }
  return added;
}

function expansionPricing(specs: readonly ParallelExpansion[]) {
  const pricing: NonNullable<BoxDefinition["parallelPricing"]> = {};
  for (const spec of specs) {
    const cents = Math.round(spec.defaultUsd * 100);
    const known = pricing[spec.targetParallel];
    // Prices are looked up by variant, so two values would misprice one range.
    if (known && known.cents !== cents)
      throw Error("Conflicting default prices for " + spec.targetParallel);
    pricing[spec.targetParallel] ??= {
      cents,
      samples: spec.defaultSamples,
      provenance: spec.defaultProvenance,
    };
  }
  return pricing;
}

function sportKey(label: string) {
  const entry = Object.entries(sportLabels).find(([, l]) => l === label);
  if (!entry) throw Error("Unknown sport " + label);
  return entry[0] as Sport;
}

/** Short set label for cards without a photo, such as "Series 2 • 26". */
function shortCardLabel(brand: string, title: string, year: number) {
  // "Series 1" alone would read as the Topps flagship set.
  const set =
    brand === "Upper Deck" ? "UD " + title.replace(/^Series /, "S") : title;
  return `${set} • ${String(year).slice(-2)}`;
}

/**
 * Turns a verified dataset in data/boxes into a catalog box. Every price,
 * count, rate and source comes from the dataset. Its cards are generic, one
 * per variant, so no player, number or checklist is ever implied.
 */
export function datasetBox(
  input: unknown,
  {
    brand,
    wrapperTitle,
    groups,
  }: {
    brand: string;
    /** Short title on the pack drawing. */
    wrapperTitle: string;
    /** Group of every variant except "Base". Use "Other" when unsure. */
    groups: Record<string, VariantGroup>;
  },
) {
  const d = datasetSchema.parse(input);
  const expansions = d.parallelExpansions;
  const m = validateModel(d.model, (m) => expandParallels(m, expansions ?? []));
  const fail = (text: string) => Error(`Invalid dataset "${d.id}": ${text}`);
  if (m.packs !== d.packsPerBox || m.regular.length !== d.cardsPerPack)
    throw fail("pack layout differs from the model");
  const groupOf = (variant: string) => {
    if (!Object.hasOwn(groups, variant)) throw fail("no group for " + variant);
    return groups[variant];
  };
  const variants = m.cards.map((c) => c.parallel).filter((v) => v !== "Base");
  const published = d.publishedPackOdds;
  const average = d.boxGuarantees.some((g) => g.basis === "average");
  const contents = d.boxGuarantees
    .map((g) => g.count + " × " + g.slot)
    .join(", ");
  const bonus = (m.bonusPacks ?? []).filter((b) => b.includedInBox);
  const shortFormat = d.format.replace(/ Box$/, "");
  const year = Number.parseInt(d.name, 10);

  return defineBox({
    id: d.id,
    name: d.name,
    setName: d.name.endsWith(" " + d.format)
      ? d.name.slice(0, -d.format.length - 1)
      : d.name,
    year,
    brand,
    sport: sportKey(d.sport),
    format: d.format,
    sku: m.sku,
    setId: m.setId,
    version: m.version,
    marketPrice: {
      amount: d.marketPrice,
      currency: "USD",
      retailer: d.priceSource,
      date: d.priceObservedDate,
      note: "One retailer's price for a single box. Other retailers differ.",
    },
    packsPerBox: d.packsPerBox,
    cardsPerPack: d.cardsPerPack,
    bonusPacks: m.bonusPacks,
    packRules: {
      slots: m.regular,
      guarantee: m.guarantee,
      rules: m.rules,
      uniqueBase: m.uniqueBase,
      uniquePools: m.uniquePools,
      plainBonus: m.bonus,
    },
    odds: {
      slots: m.slots,
      rates: Object.entries(published).map(([name, denominator]) => ({
        name,
        denominator,
        group: groupOf(name),
      })),
      groups: Object.fromEntries(
        variants
          .filter((v) => !Object.hasOwn(published, v))
          .map((v) => [v, groupOf(v)]),
      ),
      provenance: d.oddsProvenance,
      guarantees: d.boxGuarantees,
    },
    cardPool: m.cards,
    baseSetSize: d.baseSetSize,
    ...(expansions ? { parallelPricing: expansionPricing(expansions) } : {}),
    genericCards: false,
    artwork: {
      path:
        (
          boxArtwork as Record<
            string,
            {
              path: string;
              samples: {
                id: string;
                player: string;
                ext: string;
                landscape: boolean;
              }[];
            }
          >
        )[d.id]?.path ?? `/card-art/${d.id}/`,
      samples:
        (
          boxArtwork as Record<
            string,
            {
              path: string;
              samples: {
                id: string;
                player: string;
                ext: string;
                landscape: boolean;
              }[];
            }
          >
        )[d.id]?.samples ?? [],
      wrapper: { title: wrapperTitle, subtitle: shortFormat.toUpperCase() },
      cardLabel: shortCardLabel(brand, wrapperTitle, year),
    },
    priceTemplateUrl: `/price-templates/${d.id}.csv`,
    sources: d.sources,
    reviewed: d.priceObservedDate,
    notes: {
      disclaimer: `Partial ${shortFormat} simulation · Estimated pulls from advertised box contents${Object.keys(published).length ? " and selected published rates" : ""}. Generic card slots, assumed slot rules, no resale projections.`,
      coverage: "Generic card slots · Estimated pack layout",
      excluded:
        "Player and card number odds and other inserts are not modeled.",
      details: [
        `Advertised per box${average ? ", on average" : ""}: ${contents}.`,
        d.oddsNotes,
        ...(bonus.length
          ? [
              `Separate bonus packs (number × cards): ${d.bonusPacksSummary}. Their contents are not identified, so the bonus pack breakdown counts every ${bonus.map((b) => b.name).join(" or ")} card as a hit.`,
            ]
          : [`Separate bonus packs: ${d.bonusPacksSummary}.`]),
      ],
      guide: [
        `Each modeled box has ${d.packsPerBox} regular packs of ${d.cardsPerPack}, ${d.totalCards} cards in total with any bonus packs. Separate bonus packs: ${d.bonusPacksSummary}.`,
        "Every pull is a generic slot such as an autograph or a parallel. No player, team or card number is simulated. Base stands for all remaining positions, including inserts that are not modeled.",
        "Published ratios are read as independent chances per pack. Other advertised contents use a fixed position in randomly chosen packs or their average per pack. The pack layout is an estimate, so counts of average items vary between boxes.",
        d.oddsNotes,
        [
          `Listed base set size: ${d.baseSetSize}.`,
          `Release date: ${d.releaseDate ?? "unconfirmed"}.`,
          "The number of plain base cards in a box is unknown.",
          ...d.keyPlayers.map(
            (p) => `Reference subject, not simulated: ${p.name} (${p.notes}).`,
          ),
        ].join(" "),
      ],
    },
  });
}
