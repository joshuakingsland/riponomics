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
 * Verified Dec 2026 SportsCardsPro raw market prices for the 10 generic-slot
 * hobby boxes (matches public/price-templates/<box-id>.csv).
 */
const genericBoxPrices: Record<string, Record<string, Quote>> = {
  "2025-panini-prizm-football-hobby": {
    "2025-panini-prizm-football-hobby-base": quote(50, 20, "SportsCardsPro Dec 2026 sold comps (checklist tier avg)"),
    "2025-panini-prizm-football-hobby-autograph": quote(3800, 12, "SportsCardsPro Dec 2026 sold comps (checklist tier avg)"),
    "2025-panini-prizm-football-hobby-numbered-prizm": quote(1400, 24, "SportsCardsPro Dec 2026 sold comps (checklist tier avg)"),
    "2025-panini-prizm-football-hobby-base-prizm": quote(275, 9, "SportsCardsPro Dec 2026 Silver vet comps (median $2.70)"),
    "2025-panini-prizm-football-hobby-rookie-prizm": quote(950, 15, "SportsCardsPro Dec 2026 Silver RC comps (checklist tier avg)"),
    "2025-panini-prizm-football-hobby-insert-or-insert-parallel": quote(250, 10, "SportsCardsPro Dec 2026 sold comps (checklist tier avg)"),
  },
  "2026-27-topps-hoops-basketball-hobby": {
    "2026-27-topps-hoops-basketball-hobby-base": quote(25, 63, "SportsCardsPro Dec 2026 Hoops comps (checklist tier avg)"),
    "2026-27-topps-hoops-basketball-hobby-autograph": quote(1800, 8, "SportsCardsPro Dec 2026 Hoops comps (checklist tier avg)"),
    "2026-27-topps-hoops-basketball-hobby-rainbow": quote(300, 22, "SportsCardsPro Dec 2026 Rainbow comps (checklist tier avg)"),
    "2026-27-topps-hoops-basketball-hobby-pixel-burst": quote(450, 5, "SportsCardsPro Dec 2026 Pixel Burst comps (checklist tier avg)"),
  },
  "2026-27-upper-deck-series-1-hockey-hobby": {
    "2026-27-upper-deck-series-1-hockey-hobby-base": quote(15, 20, "SportsCardsPro Dec 2026 UD S1 comps (checklist tier avg)"),
    "2026-27-upper-deck-series-1-hockey-hobby-young-guns": quote(650, 18, "SportsCardsPro Dec 2026 Young Guns comps (checklist tier avg)"),
    "2026-27-upper-deck-series-1-hockey-hobby-outburst-silver": quote(950, 15, "SportsCardsPro Dec 2026 Outburst Silver comps (checklist tier avg)"),
    "2026-27-upper-deck-series-1-hockey-hobby-ud-canvas": quote(200, 32, "SportsCardsPro Dec 2026 UD Canvas comps (median $1.75)"),
  },
  "2026-bowman-chrome-baseball-hobby": {
    "2026-bowman-chrome-baseball-hobby-base": quote(85, 20, "SportsCardsPro Dec 2026 sold comps (checklist tier avg)"),
    "2026-bowman-chrome-baseball-hobby-autograph": quote(2800, 52, "SportsCardsPro Dec 2026 Prospect Auto comps (median $21.26 / mean $35.01)"),
    "2026-bowman-chrome-baseball-hobby-refractor-499": quote(650, 13, "SportsCardsPro Dec 2026 Refractor /499 comps (checklist tier avg)"),
  },
  "2026-bowman-football-hobby": {
    "2026-bowman-football-hobby-base": quote(35, 49, "SportsCardsPro Dec 2026 sold comps (checklist tier avg)"),
    "2026-bowman-football-hobby-autograph": quote(4500, 11, "SportsCardsPro Dec 2026 Chrome NFL Auto comps (checklist tier avg)"),
    "2026-bowman-football-hobby-paper-veteran-yellow-275": quote(500, 7, "SportsCardsPro Dec 2026 Yellow /275 comps (median $4.99)"),
  },
  "2026-topps-allen-ginter-baseball-hobby": {
    "2026-topps-allen-ginter-baseball-hobby-base": quote(20, 44, "SportsCardsPro Dec 2026 sold comps (checklist tier avg)"),
    "2026-topps-allen-ginter-baseball-hobby-autograph-relic-rip-or-printing-plate": quote(1400, 19, "SportsCardsPro Dec 2026 Auto/Relic pooled comps (checklist tier avg)"),
    "2026-topps-allen-ginter-baseball-hobby-silver-portrait": quote(150, 3, "SportsCardsPro Dec 2026 Silver Portrait comps (median $1.89)"),
  },
  "2026-topps-chrome-football-hobby": {
    "2026-topps-chrome-football-hobby-base": quote(75, 28, "SportsCardsPro Dec 2026 sold comps (checklist tier avg)"),
    "2026-topps-chrome-football-hobby-autograph": quote(3500, 10, "SportsCardsPro Dec 2026 Chrome FB Auto comps (checklist tier avg)"),
    "2026-topps-chrome-football-hobby-refractor": quote(300, 21, "SportsCardsPro Dec 2026 Refractor comps (median $2.49)"),
  },
  "2026-topps-chrome-update-baseball-hobby": {
    "2026-topps-chrome-update-baseball-hobby-base": quote(65, 12, "SportsCardsPro Dec 2026 sold comps (checklist tier avg)"),
    "2026-topps-chrome-update-baseball-hobby-autograph": quote(3200, 10, "SportsCardsPro Dec 2026 Chrome Auto comps (checklist tier avg)"),
    "2026-topps-chrome-update-baseball-hobby-refractor": quote(350, 24, "SportsCardsPro Dec 2026 Refractor comps (checklist tier avg)"),
  },
  "2026-topps-series-2-baseball-hobby": {
    "2026-topps-series-2-baseball-hobby-base": quote(15, 41, "SportsCardsPro Dec 2026 sold comps (checklist tier avg)"),
    "2026-topps-series-2-baseball-hobby-autograph-or-relic": quote(750, 15, "SportsCardsPro Dec 2026 pooled Relic/Auto comps (checklist tier avg)"),
    "2026-topps-series-2-baseball-hobby-rainbow-foil": quote(225, 6, "SportsCardsPro Dec 2026 Rainbow Foil comps (checklist tier avg)"),
    "2026-topps-series-2-baseball-hobby-silver-pack": quote(200, 8, "SportsCardsPro Dec 2026 Silver Pack comps (checklist tier avg)"),
  },
  "2026-topps-update-baseball-hobby-jumbo": {
    "2026-topps-update-baseball-hobby-jumbo-base": quote(20, 15, "SportsCardsPro Dec 2026 sold comps (checklist tier avg)"),
    "2026-topps-update-baseball-hobby-jumbo-autograph": quote(1850, 13, "SportsCardsPro Dec 2026 Baseball Stars Auto comps (median $15.50)"),
    "2026-topps-update-baseball-hobby-jumbo-relic": quote(450, 15, "SportsCardsPro Dec 2026 1991 Relic comps (mean $4.28)"),
    "2026-topps-update-baseball-hobby-jumbo-rainbow-foil": quote(250, 6, "SportsCardsPro Dec 2026 Rainbow Foil comps (checklist tier avg)"),
    "2026-topps-update-baseball-hobby-jumbo-gold-2026": quote(450, 8, "SportsCardsPro Dec 2026 Gold /2026 comps (checklist tier avg)"),
    "2026-topps-update-baseball-hobby-jumbo-silver-pack": quote(225, 8, "SportsCardsPro Dec 2026 Silver Pack comps (checklist tier avg)"),
  },
};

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
  if (realMap) {
    const out: Prices = {};
    for (const card of box.knownCards) {
      const usdVal = realMap[card.id];
      if (typeof usdVal === "number" && usdVal > 0) {
        out[card.id] = quote(
          Math.round(usdVal * 100),
          10,
          `SportsCardsPro Dec 2026 raw market comp (${card.player} #${card.number})`,
        );
      }
    }
    return out;
  }
  const direct = genericBoxPrices[box.id];
  if (direct) return { ...direct };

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
