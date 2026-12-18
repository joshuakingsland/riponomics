import file from "../../data/pennant.json";
import manifest from "../../data/sources.json";
import { defineBox } from "./types";

/** Fictional, fully priced product. Kept apart from the real boxes. */
export default defineBox({
  id: "pennant-league-demo",
  name: file.name,
  year: 2026,
  brand: "Pennant League",
  sport: "baseball",
  format: file.format,
  sku: file.sku,
  setId: file.setId,
  version: file.version,
  demo: true,
  defaultPrices: { box: 30, pack: 5 },
  packsPerBox: file.packs,
  cardsPerPack: file.regular.length,
  packRules: {
    slots: file.regular,
    guarantee: file.guarantee,
    plainBonus: file.bonus,
  },
  odds: { slots: file.slots, rates: [] },
  cardPool: file.cards,
  artwork: {
    samples: [],
    cardLabel: "PL • 26",
    wrapper: { title: "Pennant", subtitle: "LEAGUE" },
  },
  priceTemplateUrl: "/prices.csv",
  sources: [
    {
      id: manifest.demo.id,
      location: "data/pennant.json",
      denominator: manifest.demo.denominator,
      fact: manifest.demo.origin,
    },
  ],
  reviewed: "2026-12-18",
  notes: {
    details: [
      "Six packs of eight cards and one two-card Spotlight bonus pack. One autograph replaces a foil in each box. A loose pack comes from a random regular pack position.",
    ],
  },
});
