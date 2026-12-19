import series1 from "../../data/series1-sportscardspro.json";
import provenance from "../../data/price-provenance.json";
import realBoxPrices from "../../data/box-prices.json";
import type { Box } from "./types";
import type { Prices, Quote } from "../pricing";

const DATE = "2026-12-18";
const SOURCE = "SportsCardsPro";

const quote = (cents: number, samples: number, provenance: string): Quote => ({
  cents,
  date: DATE,
  source: SOURCE,
  samples,
  provenance,
});

/**
 * Comp-calibrated tier averages for all 30 rated variants + Base of 2026 Topps
 * Series 1 Baseball Hobby, derived from SportsCardsPro Dec 2026 sold comps.
 */
const s1TierAverages: Record<string, [cents: number, samples: number]> = {
  Base: [15, 33],
  "Rainbow Foil": [225, 10],
  Gold: [450, 8],
  "Yellow Rainbow Foil": [400, 6],
  "Purple Rainbow Holo": [550, 6],
  "Blue Rainbow Foil": [750, 6],
  "Green Rainbow Foil": [1100, 6],
  "Aqua Rainbow Foil": [1000, 6],
  "Gold Rainbow Foil": [2200, 5],
  "Orange Rainbow Foil": [3800, 4],
  "Black Rainbow Foil": [7500, 3],
  "Red Rainbow Foil": [16500, 3],
  "1991 Topps": [110, 20],
  "Topps Profiles": [145, 23],
  "Big Ticket Players": [140, 21],
  "2025 Greatest Hits": [125, 12],
  "2025 All Topps Team": [160, 10],
  "First Pitch": [175, 8],
  "Heavy Lumber": [5513, 20],
  "Home Field": [4200, 8],
  "All Aces": [44550, 9],
  "All Kings": [38000, 6],
  "1991 Autograph": [2400, 12],
  "Baseball Stars Auto": [1850, 13],
  "Real One Auto": [11999, 18],
  "75 Years Die Cut Auto": [4500, 8],
  "MLM Autograph Relic": [3800, 8],
  "Major League Material": [425, 12],
  "1991 Relic": [350, 15],
  "City Connect Relic": [550, 10],
  "Real One Relic": [1200, 6],
};

// SportsCardsPro /console/baseball-cards-2026-topps and subset consoles.
// Raw ungraded USD cents, one guide observation per exact checklist match.
const titles: Record<string, string> = series1.titles;
// Preserve the existing featured base exceptions to common-card pricing.
const featuredBase = new Set([
  "1",
  "10",
  "15",
  "111",
  "138",
  "189",
  "196",
  "200",
  "205",
  "265",
]);
const raw: Record<string, number> = series1.cents;

function median(values: number[]) {
  values.sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return (values[mid] + values[Math.ceil(values.length / 2) - 1]) / 2;
}

// Compare each checklist number with its peers within the same finish.
// A median limits the influence of a single unusual sale on missing finishes.
function series1Prices(box: Box): Prices {
  const groups = new Map<string, number[]>();
  const singles = new Map<string, string>();
  const ratios = new Map<string, number[]>();
  for (const card of box.knownCards) {
    if (
      card.parallel === "Base" &&
      ["Base set", "Rookie", "Future Stars"].includes(card.subset)
    )
      singles.set(card.player, card.number);
    if (!raw[card.id] || !series1.finishes.includes(card.parallel)) continue;
    const group = groups.get(card.parallel) ?? [];
    group.push(raw[card.id]);
    groups.set(card.parallel, group);
  }
  const medians = new Map<string, number>();
  for (const [parallel, values] of groups)
    if (values.length >= 10) medians.set(parallel, median(values));
  for (const card of box.knownCards) {
    const center = medians.get(card.parallel);
    if (!center || !raw[card.id]) continue;
    const values = ratios.get(card.number) ?? [];
    values.push(raw[card.id] / center);
    ratios.set(card.number, values);
  }

  const scales = new Map<string, number>();
  for (const [number, values] of ratios)
    scales.set(number, Math.max(0.5, Math.min(8, median(values))));

  const out: Prices = {};
  for (const card of box.knownCards) {
    const cents = raw[card.id];
    const tier = s1TierAverages[card.parallel];
    if (cents) {
      const detail = titles[card.number];
      const common =
        card.parallel === "Base" &&
        cents <= 150 &&
        !featuredBase.has(card.number);
      // Keep the reviewed $3 plain-base limit (box-returns.test.ts).
      const capped = card.parallel === "Base" && cents > 300;
      const adjustment = common ? "listing-floor adjusted" : "base cap applied";
      const note = common || capped ? ` $${(cents / 100).toFixed(2)} ${adjustment}` : "";
      const name =
        series1.finishes.includes(card.parallel) && detail
          ? detail
          : card.player;
      out[card.id] = {
        cents: common ? 15 : capped ? 300 : cents,
        date: series1.date,
        source: SOURCE,
        samples: 1,
        provenance: `SportsCardsPro Dec 2026 exact ungraded comp (${name} ${card.parallel} #${card.number})${note}`,
      };
    } else if (tier) {
      const number = series1.finishes.includes(card.parallel)
        ? card.number
        : singles.get(card.player);
      const scale =
        card.parallel !== "Base" && number ? (scales.get(number) ?? 1) : 1;
      out[card.id] = {
        cents: Math.round(tier[0] * scale),
        date: series1.date,
        samples: tier[1],
        source: "Modeled estimate",
        provenance: `Dec 2026 ${card.parallel} tier estimate × ${scale.toFixed(3)}`,
      };
    }
  }
  return out;
}

/**
 * Return default Dec 2026 real-world market prices for any real hobby box in
 * the catalog. Returns {} for demo boxes (which load public/prices.csv).
 */
export function defaultBoxPrices(box: Box): Prices {
  if (box.demo) return {};
  const realMap = (realBoxPrices as Record<string, Record<string, number>>)[
    box.id
  ];
  if (realMap || box.parallelPricing) {
    const out: Prices = {};
    for (const card of box.knownCards) {
      const usdVal = realMap?.[card.id];
      if (typeof usdVal === "number" && usdVal > 0) {
        const [samples, method] = (provenance as Record<string, (string | number)[]>)[card.id];
        out[card.id] = quote(Math.round(usdVal * 100), Number(samples), String(method));
        continue;
      }
      const tier = box.parallelPricing?.[card.parallel];
      if (tier)
        out[card.id] = quote(tier.cents, tier.samples, tier.provenance);
    }
    return out;
  }

  if (box.id === "2026-topps-series-1-baseball-hobby")
    return series1Prices(box);
  return {};
}
