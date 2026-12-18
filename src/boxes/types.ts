import { z } from "zod";

const str = z.string().trim().min(1);
/**
 * An independent per-pack draw that triggers with `probability` and then picks
 * a card from `slot`.
 * - "replace-base": the card takes a plain base position, so pack size is fixed.
 * - "dedicated": the card gets its own extra position, so a triggered pack is
 *   one card longer.
 */
const slotRule = z.strictObject({
  name: str,
  slot: str,
  probability: z.number().positive().max(1),
  replacement: z.enum(["replace-base", "dedicated"]),
});
/** A separate pack type supplied with the box, such as a Silver Pack. */
const bonusPack = z.strictObject({
  id: str,
  name: str,
  packsPerBox: z.int().positive().max(100),
  cardsPerPack: z.int().positive().max(100),
  slots: z.array(str).min(1).max(100),
  rules: z.array(slotRule).max(100).optional(),
  /** When false the configuration is kept but box openings leave it out. */
  includedInBox: z.boolean(),
});
const packs = z.int().positive().max(100);
const slotNames = z.array(str).min(1).max(100);
const plainBonus = z.array(slotNames).max(20);
const bonusPacks = z.array(bonusPack).max(20);
const rules = z.array(slotRule).max(100);
const guarantee = z.strictObject({
  index: z.int().nonnegative(),
  count: z.int().nonnegative(),
  slot: str,
});
const slots = z.record(str, z.record(str, z.number().positive().max(1)));
const cards = z
  .array(
    z.strictObject({
      id: str,
      number: str,
      player: str,
      team: str,
      subset: str,
      parallel: str,
      serial: z.int().positive().nullable(),
    }),
  )
  .min(1);
/** What the engine needs to open a box. Derived from a box by defineBox(). */
const modelSchema = z.strictObject({
  name: str,
  sport: str,
  setId: str,
  format: str,
  sku: str,
  version: str,
  source: str,
  uniqueBase: z.boolean().optional(),
  packs,
  regular: slotNames,
  bonus: plainBonus,
  bonusPacks: bonusPacks.optional(),
  rules: rules.optional(),
  guarantee,
  slots,
  cards,
});
export type Model = z.infer<typeof modelSchema>;
export type Card = Model["cards"][number];
export type SlotRule = z.infer<typeof slotRule>;
export type BonusPack = z.infer<typeof bonusPack>;
export type PackSource = {
  kind: "regular" | "bonus";
  label: string;
  /** Set for packs that come from a `bonusPacks` entry. */
  bonusPackId?: string;
};
export type PackPlan = {
  source: PackSource;
  slots: string[];
  rules: SlotRule[];
};

/** Every pack in a box in opening order, before guaranteed replacements. */
export function boxLayout(m: Model): PackPlan[] {
  return [
    ...Array.from({ length: m.packs }, (_, i): PackPlan => ({
      source: { kind: "regular", label: "Pack " + (i + 1) },
      slots: m.regular,
      rules: m.rules ?? [],
    })),
    ...m.bonus.map((slots): PackPlan => ({
      source: { kind: "bonus", label: "Bonus pack" },
      slots,
      rules: [],
    })),
    ...(m.bonusPacks ?? [])
      .filter((b) => b.includedInBox)
      .flatMap((b) =>
        Array.from({ length: b.packsPerBox }, (_, i): PackPlan => ({
          source: {
            kind: "bonus",
            label: b.name + (b.packsPerBox > 1 ? " " + (i + 1) : ""),
            bonusPackId: b.id,
          },
          slots: b.slots,
          rules: b.rules ?? [],
        })),
      ),
  ];
}
/** A position that always yields a base card, and so can be replaced. */
export const isBaseSlot = (m: Pick<Model, "slots">, slot: string) =>
  Object.keys(m.slots[slot]).every((variant) => variant === "Base");
/** Variant name for guaranteed hits that the published rates do not cover. */
export const unresolved = "Other auto or relic";

/** Cross-field rules for a model whose shape has already been parsed. */
function checkModel(m: Model) {
  const g = m.guarantee;
  const variants = new Set(m.cards.map((c) => c.parallel));
  const bonusPacks = m.bonusPacks ?? [];
  const rules = [
    ...(m.rules ?? []),
    ...bonusPacks.flatMap((b) => b.rules ?? []),
  ];
  const slots = new Set([
    ...m.regular,
    ...m.bonus.flat(),
    ...bonusPacks.flatMap((b) => b.slots),
    ...rules.map((r) => r.slot),
    g.slot,
  ]);
  if (new Set(m.cards.map((c) => c.id)).size !== m.cards.length)
    throw Error("Duplicate card ID");
  if (g.index >= m.regular.length || g.count > m.packs)
    throw Error("Invalid replacement");
  for (const s of slots)
    if (!Object.hasOwn(m.slots, s)) throw Error("Unknown slot " + s);
  if (new Set(bonusPacks.map((b) => b.id)).size !== bonusPacks.length)
    throw Error("Duplicate bonus pack ID");
  if (bonusPacks.some((b) => b.slots.length !== b.cardsPerPack))
    throw Error("Bonus pack slots must match cardsPerPack");
  if (rules.some((r) => Object.hasOwn(m.slots[r.slot], "Base")))
    throw Error("Rule slots cannot contain base cards");
  // Every rule can trigger in the same pack. Reserving a base position for each
  // one keeps the configured probabilities exact.
  const guaranteed = m.regular.with(g.index, g.slot);
  for (const [layout, packRules] of [
    ...(g.count < m.packs ? [[m.regular, m.rules] as const] : []),
    ...(g.count > 0 ? [[guaranteed, m.rules] as const] : []),
    ...bonusPacks.map((b) => [b.slots, b.rules] as const),
  ])
    if (
      (packRules ?? []).filter((r) => r.replacement === "replace-base").length >
      layout.filter((s) => isBaseSlot(m, s)).length
    )
      throw Error("Not enough base slots to replace");
  const eligible = new Set<string>();
  for (const [s, weights] of Object.entries(m.slots)) {
    if (
      !slots.has(s) ||
      Math.abs(Object.values(weights).reduce((x, y) => x + y, 0) - 1) > 1e-12
    )
      throw Error("Invalid slot probabilities in " + s);
    for (const key in weights) {
      if (!variants.has(key)) throw Error("No eligible cards for " + key);
      eligible.add(key);
    }
  }
  for (const v of variants)
    if (!eligible.has(v)) throw Error("Ineligible variant " + v);
  if (
    m.uniqueBase &&
    m.cards.filter((c) => c.parallel === "Base").length <
      boxLayout(m).reduce((sum, pack) => sum + pack.slots.length, 0)
  )
    throw Error("Insufficient base pool");
  return m;
}
export const validateModel = (input: unknown) =>
  checkModel(modelSchema.parse(input));

export const sportLabels = {
  baseball: "Baseball",
  football: "Football",
  basketball: "Basketball",
  hockey: "Hockey",
  multisport: "Multi-sport",
  racing: "Racing",
} as const;
const sport = z.enum([
  "baseball",
  "football",
  "basketball",
  "hockey",
  "multisport",
  "racing",
]);
export type Sport = z.infer<typeof sport>;

const https = z.url({ protocol: /^https$/ });
/** US dollars with at most two decimals, within the range of the price input. */
const usd = z
  .number()
  .min(0)
  .max(999999.99)
  .refine((x) => Math.abs(x * 100 - Math.round(x * 100)) < 1e-6, {
    message: "Use at most two decimals",
  });
const rate = z.strictObject({
  /** Variant name. Must equal `parallel` on the cards it covers. */
  name: str,
  group: z.enum(["Parallel", "Insert", "Hit"]),
  /** N in the published 1:N packs. */
  denominator: z.number().min(1),
  /** Checklist section, used by ratedPool(). */
  checklist: str.optional(),
  /** Print run, copied to each card by ratedPool(). */
  serial: z.int().positive().optional(),
  oddsPage: z.int().positive().optional(),
  checklistPage: z.int().positive().optional(),
});
export type Rate = z.infer<typeof rate>;
const artworkSample = z.strictObject({
  /** Card ID, also the file name. */
  id: str,
  player: str,
  ext: z.string().regex(/^(webp|jpg|png|avif)$/),
  landscape: z.boolean(),
  source: https.optional(),
  asset: https.optional(),
  /** A second source for the same card. Only alternates may repeat an ID. */
  alternate: z.boolean().optional(),
});
export type ArtworkSample = z.infer<typeof artworkSample>;

const boxSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: str,
  setName: str.optional(),
  year: z.int().min(1900).max(2100),
  brand: str,
  sport,
  format: str,
  region: str.optional(),
  sku: str.optional(),
  setId: z.string().regex(/^[A-Za-z0-9]+$/),
  version: str,
  demo: z.boolean().optional(),
  marketPrice: z
    .strictObject({
      amount: usd.positive(),
      currency: z.literal("USD"),
      url: https,
      date: z.iso.date(),
      note: str.optional(),
    })
    .optional(),
  defaultPrices: z
    .strictObject({ box: usd.optional(), pack: usd.optional() })
    .optional(),
  packsPerBox: packs,
  cardsPerPack: z.int().positive().max(100),
  bonusPacks: bonusPacks.optional(),
  unmodeledBonusPacks: z
    .array(
      z.strictObject({
        name: str,
        packsPerBox: packs,
        cardsPerPack: z.int().positive().max(100).optional(),
      }),
    )
    .max(20)
    .optional(),
  packRules: z.strictObject({
    slots: slotNames,
    guarantee: guarantee.optional(),
    rules: rules.optional(),
    uniqueBase: z.boolean().optional(),
    plainBonus: plainBonus.optional(),
  }),
  odds: z.strictObject({ slots, rates: z.array(rate) }),
  cardPool: cards,
  artwork: z.strictObject({
    path: z
      .string()
      .regex(/^\/([\w.-]+\/)+$/)
      .optional(),
    samples: z.array(artworkSample),
    goldSerial: z.int().positive().optional(),
    cardLabel: str.optional(),
    wrapper: z.strictObject({ title: str, subtitle: str }).optional(),
  }),
  priceTemplateUrl: z
    .string()
    .regex(/^\/[\w.-]+\.csv$/)
    .optional(),
  sources: z
    .array(
      z.strictObject({
        id: str,
        url: https.optional(),
        location: str,
        denominator: str.optional(),
        fact: str,
      }),
    )
    .min(1),
  modelSource: str.optional(),
  reviewed: z.iso.date(),
  featuredPlayer: str.optional(),
  notes: z
    .strictObject({
      disclaimer: str.optional(),
      coverage: str.optional(),
      excluded: str.optional(),
      details: z.array(str).optional(),
      guide: z.array(str).optional(),
      derived: str.optional(),
      openQuestions: str.optional(),
    })
    .optional(),
});
/** What a box file passes to defineBox(). See docs/adding-a-box.md. */
export type BoxDefinition = z.input<typeof boxSchema>;

const cents = (dollars: number) => Math.round(dollars * 100);

/** Validates one catalog entry and derives everything the app reads from it. */
export function defineBox(input: BoxDefinition) {
  try {
    return build(boxSchema.parse(input));
  } catch (cause) {
    throw Error(`Invalid box "${input.id}": ${(cause as Error).message}`, {
      cause,
    });
  }
}
function build(d: z.output<typeof boxSchema>) {
  const demo = d.demo ?? false;
  const setName = d.setName ?? d.name;
  const shortFormat = d.format.replace(/ Box$/i, "");
  const { packRules: p } = d;
  if (p.slots.length !== d.cardsPerPack)
    throw Error("packRules.slots must have cardsPerPack entries");
  const source = d.modelSource ?? d.sources[0].id;
  const sourceIds = new Set(d.sources.map((s) => s.id));
  if (sourceIds.size !== d.sources.length) throw Error("Duplicate source ID");
  if (!sourceIds.has(source)) throw Error("Unrecognized model source");
  if (!demo && d.sources.some((s) => !s.url))
    throw Error("Every source needs a URL");
  if (!demo && !d.marketPrice) throw Error("marketPrice is required");

  // Optional keys are left out when absent, so a model serializes the same way
  // whether or not its box mentions them.
  const model = checkModel({
    name: setName,
    sport: sportLabels[d.sport],
    setId: d.setId,
    format: d.format,
    sku: d.sku ?? d.id,
    version: d.version,
    source,
    ...(p.uniqueBase === undefined ? {} : { uniqueBase: p.uniqueBase }),
    packs: d.packsPerBox,
    regular: p.slots,
    bonus: p.plainBonus ?? [],
    ...(d.bonusPacks ? { bonusPacks: d.bonusPacks } : {}),
    ...(p.rules ? { rules: p.rules } : {}),
    guarantee: p.guarantee ?? { index: 0, count: 0, slot: p.slots[0] },
    slots: d.odds.slots,
    cards: d.cardPool,
  });
  const variants = new Set(model.cards.map((c) => c.parallel));
  const rateIndex = new Map(d.odds.rates.map((r) => [r.name, r]));
  if (rateIndex.size !== d.odds.rates.length) throw Error("Duplicate rate");
  for (const name of rateIndex.keys())
    if (name === "Base" || !variants.has(name))
      throw Error("Rate without cards: " + name);
  const knownCards = model.cards.filter((c) => c.parallel !== unresolved);
  if (
    d.featuredPlayer &&
    !knownCards.some((c) => c.player.split(" / ").includes(d.featuredPlayer!))
  )
    throw Error("Unknown featuredPlayer");
  const fronts = d.artwork.samples.filter((s) => !s.alternate).map((s) => s.id);
  if (new Set(fronts).size !== fronts.length)
    throw Error("Duplicate artwork sample");

  const boxPrice = cents(d.defaultPrices?.box ?? d.marketPrice?.amount ?? 0);
  const unmodeled = d.unmodeledBonusPacks ?? [];
  const omitted = unmodeled.map((b) => b.name);
  return {
    ...d,
    demo,
    setName,
    shortFormat,
    model,
    knownCards,
    rateIndex,
    unmodeledBonusPacks: unmodeled,
    /** Starting purchase prices in cents. A pack defaults to its box share. */
    startingPrices: {
      box: boxPrice,
      pack:
        d.defaultPrices?.pack === undefined
          ? Math.round(boxPrice / d.packsPerBox)
          : cents(d.defaultPrices.pack),
    },
    artwork: {
      ...d.artwork,
      path: d.artwork.path ?? "/card-art/",
      cardLabel: d.artwork.cardLabel ?? String(d.year),
      wrapper: d.artwork.wrapper ?? {
        title: d.brand,
        subtitle: shortFormat.toUpperCase(),
      },
    },
    notes: {
      disclaimer: `Partial ${shortFormat} simulation · Estimated pulls from selected published rates. Uniform checklist weights, assumed slot rules, no resale projections.`,
      coverage: [
        "Official checklist",
        "Estimated pack layout",
        ...omitted.map((name) => name + " excluded"),
      ].join(" · "),
      excluded: omitted.length
        ? omitted.join(", ") + " and uncovered variants are excluded."
        : "Uncovered variants are excluded.",
      details: [
        "Estimated pack layout. Pulls outside the covered groups are not simulated.",
      ],
      guide: [
        `Each modeled box has ${d.packsPerBox} regular packs of ${d.cardsPerPack}. Names, teams and card numbers come from the published checklist. Each published ratio is read as a per-pack rate. The pack layout and individual player probabilities are estimates, with equal weight for every card number in a group.`,
      ],
      ...d.notes,
    },
  };
}
export type Box = ReturnType<typeof build>;

/** Bonus packs opened with every box. */
export const bonusPerBox = (m: Model) => boxLayout(m).length - m.packs;
