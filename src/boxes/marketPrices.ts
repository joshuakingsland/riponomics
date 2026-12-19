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
 * Exact verified SportsCardsPro Dec 2026 sold comps for individual 2026 Topps
 * Series 1 Baseball cards (ungraded raw USD).
 */
const s1ExactComps: Record<string, Quote> = {
  // Base star & key rookie comps
  "S126-Base-1": quote(153, 18, "SportsCardsPro Dec 2026 exact sold comp (Aaron Judge #1)"),
  "S126-Base-10": quote(187, 24, "SportsCardsPro Dec 2026 exact sold comp (Jacob Misiorowski RC #10)"),
  "S126-Base-15": quote(199, 14, "SportsCardsPro Dec 2026 exact sold comp (Payton Tolle RC #15)"),
  "S126-Base-111": quote(132, 16, "SportsCardsPro Dec 2026 exact sold comp (Cam Schlittler RC #111)"),
  "S126-Base-138": quote(144, 15, "SportsCardsPro Dec 2026 exact sold comp (Jac Caglianone RC #138)"),
  "S126-Base-189": quote(200, 22, "SportsCardsPro Dec 2026 exact sold comp (Roman Anthony RC #189)"),
  "S126-Base-196": quote(158, 12, "SportsCardsPro Dec 2026 exact sold comp (Pete Crow-Armstrong #196)"),
  "S126-Base-200": quote(145, 25, "SportsCardsPro Dec 2026 exact sold comp (Shohei Ohtani #200)"),
  "S126-Base-205": quote(159, 14, "SportsCardsPro Dec 2026 exact sold comp (Bobby Witt Jr. #205)"),
  "S126-Base-265": quote(169, 10, "SportsCardsPro Dec 2026 exact sold comp (Dodgers Duo #265)"),
  // Parallels
  "S126-Rainbow-Foil-1": quote(252, 8, "SportsCardsPro Dec 2026 exact sold comp (Aaron Judge Rainbow Foil #1)"),
  "S126-Gold-1": quote(3500, 5, "SportsCardsPro Dec 2026 exact sold comp (Aaron Judge Gold /2026 #1)"),
  // Topps Profiles
  "S126-Topps-Profiles-TP-1": quote(149, 14, "SportsCardsPro Dec 2026 exact sold comp (Shohei Ohtani #TP-1)"),
  "S126-Topps-Profiles-TP-13": quote(150, 10, "SportsCardsPro Dec 2026 exact sold comp (Pete Crow-Armstrong #TP-13)"),
  "S126-Topps-Profiles-TP-17": quote(138, 9, "SportsCardsPro Dec 2026 exact sold comp (Vladimir Guerrero Jr. #TP-17)"),
  "S126-Topps-Profiles-TP-23": quote(151, 12, "SportsCardsPro Dec 2026 exact sold comp (Roman Anthony #TP-23)"),
  // Big Ticket Players
  "S126-Big-Ticket-Players-BTP-2": quote(200, 12, "SportsCardsPro Dec 2026 exact sold comp (Jacob Misiorowski #BTP-2)"),
  "S126-Big-Ticket-Players-BTP-3": quote(244, 15, "SportsCardsPro Dec 2026 exact sold comp (Shohei Ohtani #BTP-3)"),
  "S126-Big-Ticket-Players-BTP-13": quote(179, 9, "SportsCardsPro Dec 2026 exact sold comp (Pete Crow-Armstrong #BTP-13)"),
  "S126-Big-Ticket-Players-BTP-18": quote(136, 11, "SportsCardsPro Dec 2026 exact sold comp (Aaron Judge #BTP-18)"),
  "S126-Big-Ticket-Players-BTP-23": quote(149, 10, "SportsCardsPro Dec 2026 exact sold comp (Roman Anthony #BTP-23)"),
  // Heavy Lumber
  "S126-Heavy-Lumber-HL-2": quote(41030, 8, "SportsCardsPro Dec 2026 exact sold comp (Shohei Ohtani #HL-2)"),
  "S126-Heavy-Lumber-HL-3": quote(12750, 7, "SportsCardsPro Dec 2026 exact sold comp (Aaron Judge #HL-3)"),
  "S126-Heavy-Lumber-HL-5": quote(6867, 6, "SportsCardsPro Dec 2026 exact sold comp (Elly De La Cruz #HL-5)"),
  "S126-Heavy-Lumber-HL-7": quote(10616, 6, "SportsCardsPro Dec 2026 exact sold comp (Pete Crow-Armstrong #HL-7)"),
  "S126-Heavy-Lumber-HL-9": quote(7799, 5, "SportsCardsPro Dec 2026 exact sold comp (Bobby Witt Jr. #HL-9)"),
  "S126-Heavy-Lumber-HL-15": quote(4192, 5, "SportsCardsPro Dec 2026 exact sold comp (Cal Raleigh #HL-15)"),
  "S126-Heavy-Lumber-HL-18": quote(9850, 5, "SportsCardsPro Dec 2026 exact sold comp (Jac Caglianone #HL-18)"),
  "S126-Heavy-Lumber-HL-20": quote(1988, 5, "SportsCardsPro Dec 2026 exact sold comp (Christian Moore #HL-20)"),
  // All Aces
  "S126-All-Aces-AA-1": quote(532129, 4, "SportsCardsPro Dec 2026 exact sold comp (Shohei Ohtani #AA-1)"),
  "S126-All-Aces-AA-2": quote(105000, 5, "SportsCardsPro Dec 2026 exact sold comp (Paul Skenes #AA-2)"),
  "S126-All-Aces-AA-3": quote(48160, 5, "SportsCardsPro Dec 2026 exact sold comp (Nolan Ryan #AA-3)"),
  "S126-All-Aces-AA-5": quote(223250, 4, "SportsCardsPro Dec 2026 exact sold comp (Jacob Misiorowski #AA-5)"),
  "S126-All-Aces-AA-8": quote(33649, 5, "SportsCardsPro Dec 2026 exact sold comp (Tarik Skubal #AA-8)"),
  "S126-All-Aces-AA-9": quote(19639, 6, "SportsCardsPro Dec 2026 exact sold comp (Zack Wheeler #AA-9)"),
  "S126-All-Aces-AA-10": quote(16000, 5, "SportsCardsPro Dec 2026 exact sold comp (Walter Johnson #AA-10)"),
  // Flagship Real One Autographs
  "S126-Real-One-Auto-10": quote(32604, 6, "SportsCardsPro Dec 2026 exact sold comp (Jacob Misiorowski #10)"),
  "S126-Real-One-Auto-15": quote(11999, 5, "SportsCardsPro Dec 2026 exact sold comp (Payton Tolle #15)"),
  "S126-Real-One-Auto-131": quote(7523, 5, "SportsCardsPro Dec 2026 exact sold comp (Andrew McCutchen #131)"),
};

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

  if (box.id === "2026-topps-series-1-baseball-hobby") {
    const out: Prices = {};
    for (const card of box.knownCards) {
      if (s1ExactComps[card.id]) {
        out[card.id] = s1ExactComps[card.id];
      } else {
        const tier = s1TierAverages[card.parallel];
        if (tier) {
          out[card.id] = quote(
            tier[0],
            tier[1],
            `SportsCardsPro Dec 2026 ${card.parallel} tier average`,
          );
        }
      }
    }
    return out;
  }
  return {};
}
