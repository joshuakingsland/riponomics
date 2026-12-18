import {
  boxLayout,
  isBaseSlot,
  type Card,
  type Model,
  type PackPlan,
  type PackSource,
} from "./model";
import { priceCards, type Prices, type Costs } from "./pricing";
export type Unit = "pack" | "box";
export function random(seed: number) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw Error("Invalid seed");
  // Mulberry32
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export function engine(m: Model) {
  const layout = boxLayout(m);
  const pools: Record<string, Card[]> = Object.create(null);
  for (const c of m.cards) (pools[c.parallel] ??= []).push(c);
  const slots = Object.fromEntries(
    Object.entries(m.slots).map(([key, weights]) => [
      key,
      Object.entries(weights),
    ]),
  );
  function draw(
    slot: string,
    rng: () => number,
    base?: Card[],
    remaining?: Record<string, Card[]>,
  ) {
    let left = rng();
    const options = slots[slot];
    const [variant] =
      options.find(([, w]) => (left -= w) < 0) ?? options[options.length - 1];
    if (base && variant === "Base") {
      if (base.length === 0) base.push(...pools.Base);
      const index = Math.floor(rng() * base.length);
      const card = base[index];
      base[index] = base[base.length - 1];
      base.pop();
      return card;
    }
    if (remaining) {
      let deck = remaining[variant];
      if (!deck || deck.length === 0) {
        deck = pools[variant].slice();
        remaining[variant] = deck;
      }
      const index = Math.floor(rng() * deck.length);
      const card = deck[index];
      deck[index] = deck[deck.length - 1];
      deck.pop();
      return card;
    }
    const group = pools[variant];
    return group[Math.floor(rng() * group.length)];
  }
  // Rules consume random numbers only when configured, so models without them
  // replay existing seeds unchanged.
  function applyRules({ slots: layout, rules }: PackPlan, rng: () => number) {
    const filled = [...layout];
    for (const rule of rules) {
      if (rng() >= rule.probability) continue;
      if (rule.replacement === "dedicated") filled.push(rule.slot);
      else {
        const index = filled.findLastIndex((slot) => isBaseSlot(m, slot));
        if (index < 0) throw Error("No base slot to replace");
        filled[index] = rule.slot;
      }
    }
    return filled;
  }
  function open(unit: Unit, rng: () => number) {
    const plan = layout.map((pack) => ({ ...pack, slots: [...pack.slots] }));
    const indexes = Array.from({ length: m.packs }, (_, i) => i);
    const g = m.guarantee;
    for (let i = 0; i < g.count; i++) {
      const pick = indexes.splice(Math.floor(rng() * indexes.length), 1)[0];
      plan[pick].slots[g.index] = g.slot;
    }
    const packs = unit === "pack" ? [plan[Math.floor(rng() * m.packs)]] : plan;
    const base = m.uniqueBase ? pools.Base.slice() : undefined;
    const remaining: Record<string, Card[]> | undefined = m.uniquePools
      ? Object.create(null)
      : undefined;
    return packs.map((pack) =>
      applyRules(pack, rng).map((slot) => draw(slot, rng, base, remaining)),
    );
  }
  /** Where each pack returned by open(unit) came from, in the same order. */
  function sources(unit: Unit): PackSource[] {
    return (unit === "pack" ? layout.slice(0, 1) : layout).map((p) => p.source);
  }
  // Every possible guaranteed-slot layout has the same multiset of positions.
  // A position lists the slots it may use and how likely each one is. A
  // dedicated rule's position is empty whenever the rule does not trigger.
  function positions() {
    const g = m.guarantee;
    return layout.flatMap(({ slots: regular, rules }, i) => {
      const result: [slot: string, probability: number][][] = regular.map(
        (slot, j) => [[i < g.count && j === g.index ? g.slot : slot, 1]],
      );
      const replaceable = result.filter(([[slot]]) => isBaseSlot(m, slot));
      for (const { slot, probability, replacement } of rules) {
        if (replacement === "dedicated") result.push([[slot, probability]]);
        else {
          const position = replaceable.pop()!;
          position[0][1] = 1 - probability;
          position.push([slot, probability]);
        }
      }
      return result;
    });
  }
  function chance(match: (card: Card) => boolean) {
    const rate = Object.fromEntries(
      Object.entries(pools).map(([variant, cards]) => [
        variant,
        cards.filter(match).length / cards.length,
      ]),
    );
    const clamp = (p: number) => Math.min(1, Math.max(0, p));
    // Probability that one draw from a slot matches, skipping base cards when
    // they are tracked separately below.
    const hit = (slot: string, skipBase: boolean) =>
      slots[slot].reduce(
        (p, [v, w]) => (skipBase && v === "Base" ? p : p + w * rate[v]),
        0,
      );
    if (!m.uniqueBase) {
      let none = 1;
      for (const position of positions())
        none *=
          1 -
          position.reduce((sum, [slot, p]) => sum + p * hit(slot, false), 0);
      return clamp(1 - none);
    }
    // Track no-hit probability by number of distinct base cards already
    // consumed. A mixed position can consume either zero or one base card.
    const available = pools.Base.length,
      wanted = pools.Base.filter(match).length;
    let states = [1];
    for (const position of positions()) {
      const weight = position.reduce(
        (sum, [slot, p]) => sum + p * (m.slots[slot].Base ?? 0),
        0,
      );
      const miss =
        1 -
        weight -
        position.reduce((sum, [slot, p]) => sum + p * hit(slot, true), 0);
      const next = Array<number>(states.length + 1).fill(0);
      states.forEach((p, k) => {
        if (!p) return;
        next[k] += p * miss;
        if (weight && k < available)
          next[k + 1] += p * weight * Math.max(0, 1 - wanted / (available - k));
      });
      states = next;
    }
    return clamp(1 - states.reduce((a, b) => a + b, 0));
  }
  return { open, chance, sources };
}
export function chase(p: number, n: number, cost: number) {
  if (
    !Number.isFinite(p) ||
    p < 0 ||
    p > 1 ||
    !Number.isSafeInteger(n) ||
    n < 1 ||
    !Number.isSafeInteger(cost) ||
    cost < 0
  )
    throw Error("Invalid chase inputs");
  return {
    probability: p === 1 ? 1 : -Math.expm1(n * Math.log1p(-p)),
    expected: p === 0 ? null : Math.round(cost / p),
  };
}
export function opener(m: Model, prices: Prices, c: Costs, seed: number) {
  const { open, sources } = engine(m),
    rng = random(seed);
  return (unit: Unit) => {
    const packs = open(unit, rng);
    return {
      packs,
      sources: sources(unit),
      result: priceCards(packs.flat(), prices, c),
    };
  };
}
