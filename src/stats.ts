import { opener } from "./engine";
import { product, hobby, rateIndex, unresolved } from "./model";
import { type Prices, type Costs, total, settings } from "./pricing";
export type Job = {
  sku?: string;
  prices: Prices;
  costs: Costs;
  seed: number;
  n: 1000 | 10000;
};
export function summarize(input: number[], cost: number, complete: boolean) {
  const values = [...input].sort((a, b) => a - b),
    n = values.length;
  if (!n || values.some((x) => !Number.isSafeInteger(x)))
    throw Error("Invalid sample");
  const q = (p: number) => values[Math.ceil(n * p) - 1];
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const p = values.filter((x) => x >= cost).length / n;
  const z = 1.96,
    denom = 1 + (z * z) / n,
    mid = (p + (z * z) / (2 * n)) / denom;
  const half =
    (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  const min = Math.min(values[0], 0),
    max = Math.max(cost, 1, values[n - 1]);
  const bins = Array<number>(24).fill(0);
  for (const x of values)
    bins[Math.min(23, Math.floor(((x - min) * 24) / (max - min)))]++;
  return {
    n,
    min,
    max,
    bins,
    p10: q(0.1),
    median: Math.round(
      (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2,
    ),
    p90: q(0.9),
    mean: Math.round(mean),
    se: Math.ceil(
      Math.sqrt(
        values.reduce((s, v) => s + (v - mean) ** 2, 0) /
          (n * Math.max(1, n - 1)),
      ),
    ),
    rate: complete
      ? { p, lo: Math.max(0, mid - half), hi: Math.min(1, mid + half) }
      : null,
    sparse: Math.min(n * p, n * (1 - p)) < 20,
    skew:
      mean > 0 &&
      values.slice(-Math.ceil(n * 0.01)).reduce((a, b) => a + b, 0) >
        mean * n * 0.2,
  };
}
export type Summary = ReturnType<typeof summarize>;
export function runBatch(job: Job, progress?: (n: number) => void) {
  const { seed, prices, costs, n } = job;
  if (n !== 1000 && n !== 10000) throw Error("Invalid batch size");
  const open = opener(product, prices, settings.parse(costs), seed);
  const net = [];
  for (let i = 1; i <= n; i++) {
    net.push(open("box").result.net);
    if (i % (n / 50) === 0) progress?.(i);
  }
  return summarize(
    net,
    total(costs),
    product.cards.every((c) => !!prices[c.id]),
  );
}

export function hobbyBatch(job: Job, progress?: (n: number) => void) {
  const { seed, n } = job;
  if (n !== 1000 && n !== 10000) throw Error("Invalid trial count");
  const open = opener(hobby, {}, settings.parse(job.costs), seed);
  const counts: Record<string, number> = {};
  for (const key of [...rateIndex.keys(), unresolved]) counts[key] = 0;
  for (let i = 1; i <= n; i++) {
    const seen = new Set<string>();
    for (const pack of open("box").packs)
      for (const c of pack) if (c.parallel !== "Base") seen.add(c.parallel);
    for (const name of seen) counts[name] = (counts[name] ?? 0) + 1;
    if (i % (n / 50) === 0) progress?.(i);
  }
  return counts;
}
