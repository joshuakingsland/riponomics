// Reveal effects for a fresh rip: which rarity treatment each pulled card
// gets, and when it appears. Pure, so it runs on the server and in tests.
import { isPlainBase, pullTier } from "./badges";
import { printRun } from "./cardType";
import type { Box, Card } from "./boxes";

/**
 * Rarity treatment of a pulled card, lowest to highest:
 * - "base": plain base card, no treatment.
 * - "chrome": ordinary parallel, insert, auto or relic.
 * - "gold": numbered /50 or lower, or a HIT by value.
 * - "red": numbered /10 or lower.
 * - "one": a 1/1.
 */
export type RevealTier = "base" | "chrome" | "gold" | "red" | "one";

export type RevealFx = {
  tier: RevealTier;
  /** Gets a suspense beat before it is shown. */
  sweat: boolean;
  /** The existing CHASE badge, which gets the biggest treatment. */
  chase: boolean;
  /** Carries a HIT or CHASE badge. */
  badge: boolean;
};

/** How a fresh opening is revealed in the pull grid. */
export type RevealMode = "full" | "flash" | "still";

const signedOrWorn = /auto|patch|relic|signature|material|sign/i;

/** Autograph or relic, as the subset or parallel text says. */
export const isAutoOrRelic = ({ parallel, subset }: Pick<Card, "parallel" | "subset">) =>
  signedOrWorn.test(subset) || signedOrWorn.test(parallel);

type BoxFx = Pick<Box, "artwork" | "model" | "marketPrice" | "startingPrices">;

export function revealFx(
  pull: { card: Card; cents: number },
  box: BoxFx,
): RevealFx {
  const badge = pullTier(pull, box);
  const run = printRun(box, pull.card);
  const plain = isPlainBase(pull.card);
  const tier: RevealTier =
    run === 1
      ? "one"
      : run !== null && run <= 10
        ? "red"
        : (run !== null && run <= 50) || badge
          ? "gold"
          : plain && run === null
            ? "base"
            : "chrome";
  return {
    tier,
    sweat: tier !== "base" && (badge !== null || run !== null || isAutoOrRelic(pull.card)),
    chase: badge === "chase",
    badge: badge !== null,
  };
}

/** Sound for the end of a reveal: the biggest badge among all of the pulls. */
export function revealSound(fxs: Pick<RevealFx, "badge" | "chase">[]) {
  if (fxs.some((f) => f.chase)) return "bigHit" as const;
  return fxs.some((f) => f.badge) ? ("hit" as const) : null;
}

export const BASE_STEP = 35;
export const BASE_CAP = 20;
/** Time from a card's delay until it is fully shown. */
export const TILE_MS = 340;
export const SWEAT_MS = 900;
/** Longest stretch, after the base cards, over which hits are spread. */
const SWEAT_WINDOW = 1400;
const SWEAT_STEP = 300;

/**
 * Delay in ms before each card of a page appears, in page order. Base cards
 * come in quickly from the top left. Cards that get a suspense beat follow,
 * from the least valuable to the most valuable, which the page lists first.
 */
export function revealSchedule(sweat: boolean[]): number[] {
  const delays = new Array<number>(sweat.length).fill(0);
  let shown = 0;
  sweat.forEach((s, i) => {
    if (!s) delays[i] = Math.min(shown++, BASE_CAP) * BASE_STEP;
  });
  const start = shown ? Math.min(shown - 1, BASE_CAP) * BASE_STEP + 220 : 80;
  const order = sweat.flatMap((s, i) => (s ? [i] : [])).reverse();
  const step = Math.min(SWEAT_STEP, SWEAT_WINDOW / Math.max(1, order.length));
  order.forEach((i, k) => {
    delays[i] = Math.round(start + k * step);
  });
  return delays;
}

/** When every card of a schedule has finished its entrance. */
export function revealEnd(delays: number[], sweat: boolean[]): number {
  return delays.reduce(
    (end, d, i) => Math.max(end, d + (sweat[i] ? SWEAT_MS : TILE_MS)),
    0,
  );
}

/** Moment, within a sweat entrance, when the card flips face up. */
export const SWEAT_POP = 0.55;

/** Total length of the pack tear, before the pull grid appears. */
export const RIP_MS = 1000;
export const TEAR_AT = 180;
export const SLIDE_AT = 460;

const FAST_KEY = "riponomics-fast-rip";

/** "Fast rip" preference. Off unless saved as "on". */
export function readFastRip(storage?: Pick<Storage, "getItem"> | null): boolean {
  try {
    return (storage ?? globalThis.localStorage)?.getItem(FAST_KEY) === "on";
  } catch {
    return false;
  }
}

export function saveFastRip(on: boolean, storage?: Pick<Storage, "setItem"> | null) {
  try {
    (storage ?? globalThis.localStorage)?.setItem(FAST_KEY, on ? "on" : "off");
  } catch {}
}
