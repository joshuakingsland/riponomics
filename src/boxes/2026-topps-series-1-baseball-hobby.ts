import artwork from "../../data/artwork.json";
import checklist from "../../data/hobby-checklist.json";
import manifest from "../../data/sources.json";
import { ratedPool } from "./ratedPool";
import { defineBox, type Rate } from "./types";

const setId = "S126";
const packsPerBox = 20;
const rates = manifest.rates as Rate[];
const { cardPool, slots } = ratedPool({
  setId,
  checklist,
  baseSection: "BASE SET",
  rates,
  packsPerBox,
});

export default defineBox({
  id: "2026-topps-series-1-baseball-hobby",
  name: "2026 Topps Series 1 Baseball Hobby",
  setName: manifest.name,
  year: 2026,
  brand: "Topps",
  sport: "baseball",
  format: manifest.format,
  region: manifest.region,
  sku: manifest.sku,
  setId,
  version: manifest.version,
  marketPrice: {
    amount: 239.94,
    currency: "USD",
    url: "https://www.diamondcardsonline.com/2026-topps-series-1-baseball-hobby-box/",
    date: "2026-12-18",
    note: "One retailer's in-stock asking price for a single box, shipping included. Other retailers differ.",
  },
  packsPerBox,
  cardsPerPack: 12,
  // Quantities rest on secondary sources and no odds are published, so the
  // Silver Pack is listed but never opened. See silverPack in the manifest.
  unmodeledBonusPacks: manifest.bonusPacks.map((b) => ({
    name: "Silver Pack",
    packsPerBox: b.packsPerBox,
    cardsPerPack: b.cardsPerPack,
  })),
  packRules: {
    slots: [...Array<string>(10).fill("Base"), "Feature", "Base"],
    guarantee: { count: 1, index: 11, slot: "Hit" },
    uniqueBase: true,
    uniquePools: true,
  },
  odds: { slots, rates },
  cardPool,
  baseSetSize: 350,
  artwork: {
    path: artwork.path,
    samples: artwork.samples,
    // Topps numbers the flagship Gold parallel to the year.
    goldSerial: 2026,
    cardLabel: "S1 • 26",
    wrapper: { title: "Series 1", subtitle: "HOBBY" },
  },
  priceTemplateUrl: "/topps-prices-template.csv",
  sources: manifest.sources,
  modelSource: "us-list",
  reviewed: manifest.accessed,
  featuredPlayer: "Shohei Ohtani",
  notes: {
    disclaimer:
      "Partial US Hobby simulation · Estimated pulls from selected published rates. Uniform checklist weights, assumed slot rules, no Silver Pack or resale projections.",
    excluded: "Silver Packs and uncovered variants are excluded.",
    details: [
      "Estimated regular packs only. One autograph or relic replaces a base card in one randomly selected pack. About 27% of box hits fall outside the covered subsets, so those stay unidentified. Silver Packs are excluded.",
    ],
    guide: [
      "Each modeled box has 20 regular packs of 12. The base set, player names, teams and card numbers come from the Topps checklist. We use the Hobby column for 30 selected groups, interpreting each ratio as a per-pack rate. The pack layout and individual player probabilities are estimates. The artwork is original.",
      "Ten slots always draw standard base cards. One slot draws either a parallel, an insert or another base card. The last slot normally draws a base card. In one random pack it holds the guaranteed autograph or relic instead. A loose pack samples a random position. The Silver Pack is excluded.",
      "A hit listed at 1 in N packs gets 20/N of the single box hit slot. The covered groups account for 73.27% of this slot. Other hits stay unidentified. Omitted inserts may cause the model to overstate base pulls.",
      "Player print weights are unavailable. We give each card number in a group equal weight, including all 350 base numbers for each modeled base parallel. Plain base numbers cannot repeat within one box in this model. Other draws can repeat. Player chases include named appearances on shared cards, across covered sets only. We calculate the chance of missing across the slots while tracking how many base numbers have been removed. Across n independent boxes the chance is 1 − (1 − p)ⁿ and expected spending is box cost ÷ p. Neither is guaranteed.",
    ],
    derived: manifest.derived,
    openQuestions: [
      manifest.contradictions,
      manifest.unknown,
      manifest.next,
    ].join(" "),
  },
});
