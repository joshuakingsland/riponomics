import type { Box, Card } from "./boxes";

export type BadgeThresholds = { hit: number; chase: number };
type BadgeBox = Pick<Box, "model" | "marketPrice" | "startingPrices">;

function roundedCents(dollars: number) {
  const step = dollars < 20 ? 1 : dollars < 100 ? 5 : 25;
  return Math.round(dollars / step) * step * 100;
}

export function badgeThresholds(box: BadgeBox): BadgeThresholds {
  const price = box.marketPrice?.amount ?? box.startingPrices.box / 100;
  const { packs, regular, bonusPacks } = box.model;
  const cards = packs * regular.length + (bonusPacks ?? []).reduce(
    (sum, bonus) => sum + bonus.packsPerBox * bonus.cardsPerPack,
    0,
  );
  if (cards <= 2)
    return { hit: roundedCents(price / 4), chase: roundedCents(price / 2) };
  return {
    hit: roundedCents(Math.max(5, price / 10)),
    chase: roundedCents(Math.max(25, (price * 35) / 100)),
  };
}

/**
 * An ordinary card of the base set. Series 1 files these under subsets such as
 * "Rookie" or "Team Card". In Topps Dynasty the "Base" version is itself an
 * autographed patch card, which the subset says, so it is not plain.
 */
export const isPlainBase = ({ parallel, subset }: Card) =>
  parallel === "Base" && !/auto|patch|relic|signature|material/i.test(subset);

/** Badge for a pulled card. Plain base cards never get one, at any price. */
export function pullTier(
  { card, cents }: { card: Card; cents: number },
  box: BadgeBox,
): "chase" | "hit" | null {
  if (isPlainBase(card)) return null;
  const { hit, chase } = badgeThresholds(box);
  if (cents >= chase) return "chase";
  return cents >= hit ? "hit" : null;
}
