import { z } from "zod";
import file from "../data/pennant.json";
import manifest from "../data/sources.json";
import checklist from "../data/hobby-checklist.json";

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
const schema = z.strictObject({
  name: str,
  sport: str,
  setId: str,
  format: str,
  sku: str,
  version: str,
  source: str,
  uniqueBase: z.boolean().optional(),
  packs: z.int().positive().max(100),
  regular: z.array(str).min(1).max(100),
  bonus: z.array(z.array(str).min(1).max(100)).max(20),
  bonusPacks: z.array(bonusPack).max(20).optional(),
  rules: z.array(slotRule).max(100).optional(),
  guarantee: z.strictObject({
    index: z.int().nonnegative(),
    count: z.int().nonnegative(),
    slot: str,
  }),
  slots: z.record(str, z.record(str, z.number().positive().max(1))),
  cards: z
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
    .min(1),
});
export type Model = z.infer<typeof schema>;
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
export const demo = "Demo · fictional data";
export function validate(input: unknown) {
  const m = schema.parse(input),
    g = m.guarantee;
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
  if (
    !(m.source === manifest.demo.id && m.version === manifest.demo.version) &&
    !(
      m.sku === manifest.sku &&
      m.source === "us-list" &&
      m.version === manifest.version
    )
  )
    throw Error("Unrecognized model source or version");
  if (new Set(m.cards.map((c) => c.id)).size !== m.cards.length)
    throw Error("Duplicate card ID");
  if (g.index >= m.regular.length || g.count > m.packs)
    throw Error("Invalid replacement");
  for (const s of slots)
    if (!Object.hasOwn(m.slots, s)) throw Error("Unknown slot");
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
      throw Error("Invalid slot probabilities");
    for (const key in weights) {
      if (!variants.has(key)) throw Error("No eligible cards");
      eligible.add(key);
    }
  }
  if ([...variants].some((v) => !eligible.has(v)))
    throw Error("Ineligible variant");
  if (
    m.uniqueBase &&
    m.cards.filter((c) => c.parallel === "Base").length <
      boxLayout(m).reduce((sum, pack) => sum + pack.slots.length, 0)
  )
    throw Error("Insufficient base pool");
  return m;
}
export const product = validate(file);
export const real = manifest;

export const unresolved = "Other auto or relic";
export const rateIndex = new Map(real.rates.map((r) => [r.name, r]));
export const estimate = "Estimated pulls";
export const disclaimer =
  "Partial US Hobby simulation · Estimated pulls from selected published rates. Uniform checklist weights, assumed slot rules, no Silver Pack or resale projections.";
function buildHobby() {
  const cards: Card[] = [];
  const feature: Record<string, number> = {},
    hit: Record<string, number> = {};
  const packs = 20;
  function include(variant: string, group: string, section: string) {
    const rows: Record<string, string[]> =
      checklist[section as keyof typeof checklist];
    if (!rows) throw Error("Unknown checklist section " + section);
    for (const [number, [player, team, detail]] of Object.entries(rows)) {
      cards.push({
        id: "S126-" + variant.replaceAll(" ", "-") + "-" + number,
        number,
        player,
        team,
        subset: detail || group,
        parallel: variant,
        serial: null,
      });
    }
  }
  include("Base", "Base set", "BASE SET");
  for (const row of real.rates) {
    if (!Number.isSafeInteger(row.denominator) || row.denominator < 1)
      throw Error("Invalid Hobby rate");
    include(row.name, row.group, row.checklist);
    // A named guaranteed hit can occur once in 20 packs. Preserve its
    // published per-pack marginal by assigning 20/N of the box hit slot.
    if (row.group === "Hit") hit[row.name] = packs / row.denominator;
    else feature[row.name] = 1 / row.denominator;
  }
  const remaining = (w: Record<string, number>) =>
    1 - Object.values(w).reduce((a, b) => a + b, 0);
  feature.Base = remaining(feature);
  hit[unresolved] = remaining(hit);
  cards.push({
    id: "S126-unknown",
    player: "Autograph or relic",
    team: "Subject unknown",
    parallel: unresolved,
    subset: "Unmodeled hit",
    number: "—",
    serial: null,
  });
  return validate({
    name: real.name,
    format: real.format,
    sport: "Baseball",
    setId: "S126",
    sku: real.sku,
    version: real.version,
    source: "us-list",
    packs,
    regular: [...Array(10).fill("Base"), "Feature", "Base"],
    bonus: [],
    guarantee: { count: 1, index: 11, slot: "Hit" },
    slots: { Base: { Base: 1 }, Feature: feature, Hit: hit },
    cards,
    uniqueBase: true,
  });
}
export const hobby = buildHobby();
export const catalog = (sku: string) => {
  if (sku === hobby.sku) return hobby;
  if (sku === product.sku) return product;
  throw Error("Unrecognized SKU");
};
export const knownCards = hobby.cards.filter((c) => c.parallel !== unresolved);
