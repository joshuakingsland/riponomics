import { z } from "zod";
import file from "../data/pennant.json";
import manifest from "../data/sources.json";
import checklist from "../data/hobby-checklist.json";

const str = z.string().trim().min(1);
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
export const demo = "Demo · fictional data";
export function validate(input: unknown) {
  const m = schema.parse(input),
    g = m.guarantee;
  const variants = new Set(m.cards.map((c) => c.parallel));
  const slots = new Set([...m.regular, ...m.bonus.flat(), g.slot]);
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
      m.packs * m.regular.length + m.bonus.flat().length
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
