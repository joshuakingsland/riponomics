import type { Card, Model } from "./model";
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
  const pools: Record<string, Card[]> = Object.create(null);
  for (const c of m.cards) (pools[c.parallel] ??= []).push(c);
  const slots = Object.fromEntries(
    Object.entries(m.slots).map(([key, weights]) => [
      key,
      Object.entries(weights),
    ]),
  );
  function draw(slot: string, rng: () => number, base?: Card[]) {
    let left = rng();
    const options = slots[slot];
    const [variant] =
      options.find(([, w]) => (left -= w) < 0) ?? options[options.length - 1];
    if (base && variant === "Base") {
      const index = Math.floor(rng() * base.length);
      const card = base[index];
      base[index] = base[base.length - 1];
      base.pop();
      return card;
    }
    const group = pools[variant];
    return group[Math.floor(rng() * group.length)];
  }
  function open(unit: Unit, rng: () => number) {
    const plan = Array.from({ length: m.packs }, () => [...m.regular]);
    const indexes = plan.map((_, i) => i);
    const g = m.guarantee;
    for (let i = 0; i < g.count; i++) {
      const pick = indexes.splice(Math.floor(rng() * indexes.length), 1)[0];
      plan[pick][g.index] = g.slot;
    }
    plan.push(...m.bonus);
    const packs = unit === "pack" ? [plan[Math.floor(rng() * m.packs)]] : plan;
    const base = m.uniqueBase ? pools.Base.slice() : undefined;
    return packs.map((pack) => pack.map((slot) => draw(slot, rng, base)));
  }
  function chance(match: (card: Card) => boolean) {
    // Every possible guaranteed-slot layout has the same multiset of slots.
    const g = m.guarantee;
    // Track no-hit probability by number of distinct base cards already
    // consumed. A mixed slot can consume either zero or one base card.
    if (m.uniqueBase) {
      const available = pools.Base.length,
        wanted = pools.Base.filter(match).length;
      const misses = Object.fromEntries(
        Object.entries(slots).map(([slot, options]) => [
          slot,
          options.reduce(
            (p, [v, w]) =>
              v === "Base"
                ? p
                : p + w * (1 - pools[v].filter(match).length / pools[v].length),
            0,
          ),
        ]),
      );
      let states = [1];
      function step(slot: string) {
        const weight = m.slots[slot].Base ?? 0;
        const next = Array(states.length + 1).fill(0);
        states.forEach((p, k) => {
          if (!p) return;
          next[k] += p * misses[slot];
          if (weight && k < available)
            next[k + 1] +=
              p * weight * Math.max(0, 1 - wanted / (available - k));
        });
        states = next;
      }
      for (let i = 0; i < m.packs; i++)
        m.regular.forEach((s, j) =>
          step(i < g.count && j === g.index ? g.slot : s),
        );
      m.bonus.flat().forEach(step);
      return Math.min(1, Math.max(0, 1 - states.reduce((a, b) => a + b, 0)));
    }
    function miss(s: string) {
      return (
        1 -
        slots[s].reduce(
          (p, [v, w]) =>
            p + (w * pools[v].filter(match).length) / pools[v].length,
          0,
        )
      );
    }
    let none = 1;
    for (let i = 0; i < m.packs; i++)
      m.regular.forEach(
        (s, j) => (none *= miss(i < g.count && j === g.index ? g.slot : s)),
      );
    for (const s of m.bonus.flat()) none *= miss(s);
    return Math.max(0, Math.min(1, 1 - none));
  }
  return { open, chance };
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
  const { open } = engine(m),
    rng = random(seed);
  return (unit: Unit) => {
    const packs = open(unit, rng);
    return { packs, result: priceCards(packs.flat(), prices, c) };
  };
}
