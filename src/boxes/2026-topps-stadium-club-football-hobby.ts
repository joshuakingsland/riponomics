import data from "../../data/boxes/2026-topps-stadium-club-football-hobby.json";
import { datasetBox } from "./datasetBox";
import type { VariantGroup } from "./types";

const groups: Record<string, VariantGroup> = {};
for (const variant of Object.keys(data.publishedPackOdds)) {
  groups[variant] = Object.hasOwn(data.model.slots.Autograph, variant)
    ? "Hit"
    : /^(Rookie )?(Night Vision|Bronze|Turquoise)$/.test(variant) ||
        Object.hasOwn(data.model.slots["Numbered base"], variant)
      ? "Parallel"
      : "Insert";
}

export default datasetBox(data, {
  brand: "Topps",
  wrapperTitle: "Stadium Club",
  groups,
});
