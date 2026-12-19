import { isPlainBase } from "./badges";
import { catalog, type Box, type Card } from "./boxes";
import type { Quote } from "./pricing";
import type { Opening } from "./session";

export type RankedPull = {
  card: Card;
  price: Quote | undefined;
  cents: number;
  packIndex: number;
  cardIndex: number;
  sourceLabel: string;
  isBonus: boolean;
};

export type SessionPull = RankedPull & {
  ripIndex: number;
  ripLabel: string;
  ripSeed: number;
};

const groupRank: Record<string, number> = {
  Hit: 4,
  Parallel: 3,
  Insert: 2,
  Other: 1,
  Base: 0,
};

type OpeningCards = Pick<Opening, "packs" | "prices" | "sources" | "sku">;

function flattenOpening(o: OpeningCards): RankedPull[] {
  const flat: RankedPull[] = [];
  o.packs.forEach((pack, packIndex) => {
    const src = o.sources[packIndex];
    const isBonus = src?.kind === "bonus";
    const sourceLabel = src?.label || (isBonus ? "Bonus pack" : "Pack " + (packIndex + 1));
    pack.forEach((card, cardIndex) => {
      const price = o.prices[card.id];
      flat.push({
        card,
        price,
        cents: price ? price.cents : -1,
        packIndex,
        cardIndex,
        sourceLabel,
        isBonus,
      });
    });
  });

  return flat;
}

function rank<T extends RankedPull>(flat: T[], box: Pick<Box, "groupOf">): T[] {
  flat.sort((a, b) => {
    if (b.cents !== a.cents) return b.cents - a.cents;
    const ga = groupRank[box.groupOf(a.card.parallel) ?? "Base"] ?? 0;
    const gb = groupRank[box.groupOf(b.card.parallel) ?? "Base"] ?? 0;
    if (gb !== ga) return gb - ga;
    const byPlayer = a.card.player.localeCompare(b.card.player);
    if (byPlayer !== 0) return byPlayer;
    const byNumber = a.card.number.localeCompare(b.card.number, undefined, {
      numeric: true,
    });
    if (byNumber !== 0) return byNumber;
    if (a.packIndex !== b.packIndex) return a.packIndex - b.packIndex;
    return a.cardIndex - b.cardIndex;
  });

  return flat;
}

/**
 * Flatten an opening's packs and sort all cards highest-to-lowest by market
 * value, with deterministic tie-breaking (rarity group, player, card number,
 * then original draw order). Unpriced cards always sort after priced cards.
 */
export function sortOpeningCards(
  o: OpeningCards,
  box: Pick<Box, "groupOf"> = catalog.bySku(o.sku),
): RankedPull[] {
  return rank(flattenOpening(o), box);
}

export function sortSessionCards(history: Opening[], box?: Box): SessionPull[] {
  if (!history.length) return [];
  const cards = history.flatMap((opening, ripIndex) => {
    const rip = "Rip " + (history.length - ripIndex);
    const ripLabel = rip + (opening.unit === "box" ? " (Box)" : " (Pack)");
    return flattenOpening(opening).map((pull) => ({
      ...pull,
      ripIndex,
      ripLabel,
      ripSeed: opening.seed,
      sourceLabel: rip + " · " + pull.sourceLabel,
    }));
  });
  return rank(cards, box ?? catalog.bySku(history[0].sku));
}

export function filterSessionCards(
  cards: SessionPull[],
  filter: "all" | "hits" | "value",
  hitCents: number,
): SessionPull[] {
  if (filter === "all") return cards;
  return cards.filter(
    (p) => !isPlainBase(p.card) && (filter === "hits" || p.cents >= hitCents),
  );
}
