import Papa from "papaparse";
import { z } from "zod";
import type { Card } from "./model";
export type Quote = {
  cents: number;
  date: string;
  source: string;
  samples: number;
  provenance: string;
};
export type Prices = Record<string, Quote>;
export function cents(value: string) {
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(value))
    throw Error("Enter 0 to 999999.99 with up to two decimals.");
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
export const csvHeader =
  "id,condition,currency,date,source,samples,provenance,price";
export function importPrices(
  csv: string,
  cards: Card[],
  today = new Date().toISOString().slice(0, 10),
) {
  const { data, errors, meta } = Papa.parse<Record<string, string>>(
    csv.trim(),
    { header: true, skipEmptyLines: "greedy" },
  );
  const catalog = new Set(cards.map((c) => c.id));
  const prices: Prices = {};
  if (!data.length || errors.length || meta.fields?.join(",") !== csvHeader)
    throw Error("Use the CSV template with at least one price.");
  data.forEach(
    (
      { id, condition, currency, date, source, samples, provenance, price },
      i,
    ) => {
      if (
        !catalog.has(id) ||
        Object.hasOwn(prices, id) ||
        condition !== "raw" ||
        currency !== "USD" ||
        !z.iso.date().safeParse(date).success ||
        date > today ||
        !source.trim() ||
        !provenance.trim() ||
        !/^\d{1,8}$/.test(samples)
      )
        throw Error(
          "Check row " +
            (i + 2) +
            ". Use unique card IDs, raw USD and valid dates and sources.",
        );
      prices[id] = {
        cents: cents(price),
        date,
        source,
        samples: +samples,
        provenance,
      };
    },
  );
  return prices;
}
export function flags(q: Quote, now = Date.now()) {
  return [
    now - Date.parse(q.date) > 90 * 86400000 ? "Stale" : "",
    q.samples < 3 ? "Thin" : "",
  ].filter(Boolean);
}
/** The same warnings in plain words, for one card. */
export const flagNotes = (q: Quote, now?: number) =>
  flags(q, now).map((flag) =>
    flag === "Thin" ? "Limited comp data" : "Comp older than 90 days",
  );
const money = z.int().min(0).max(99999999);
export const settings = z.strictObject({
  price: money,
  tax: money,
  inbound: money,
  fee: z.int().min(0).max(10000),
  outbound: money,
  supplies: money,
  minimum: money,
  bulk: money.nullable(),
});
export type Costs = z.infer<typeof settings>;
export const defaultCosts: Costs = {
  price: 500,
  tax: 0,
  inbound: 0,
  fee: 1200,
  outbound: 75,
  supplies: 25,
  minimum: 200,
  bulk: null,
};
export const total = (c: Costs) => c.price + c.tax + c.inbound;
export const roi = (profit: number, spend: number) =>
  spend ? profit / spend : null;
export function priceCards(cards: Card[], prices: Prices, c: Costs) {
  let gross = 0,
    net = 0,
    missing = 0,
    best: Card | null = null,
    highest = -1;
  for (const card of cards) {
    const q = prices[card.id];
    if (!q) {
      missing++;
      continue;
    }
    gross += q.cents;
    if (q.cents > highest) {
      best = card;
      highest = q.cents;
    }
    if (q.cents < c.minimum) net += c.bulk ?? 0;
    else
      net +=
        q.cents -
        Math.round((q.cents * c.fee) / 10000) -
        c.outbound -
        c.supplies;
  }
  const spend = total(c),
    profit = missing ? null : net - spend;
  // Missing sales can be skipped. With negative margins possible we cannot
  // guarantee a floor if forced to sell, so unknown cards stay unsold.
  return {
    gross,
    net,
    spend,
    missing,
    best,
    highest,
    count: cards.length,
    profit,
    roi: profit === null ? null : roi(profit, spend),
  };
}

// Floor and liquidity adjustments alone still use the card's own comp.
const modeled =
  /\b(?:model(?:ed|led)?|tier|estimat\w*|fallback|median|extrapolat\w*|replac\w*|prox(?:y|ies))\b/i;

export function priceSourceLabel(q: Quote): string {
  return q.source === "SportsCardsPro" && modeled.test(q.provenance)
    ? "Modeled estimate"
    : q.source;
}
