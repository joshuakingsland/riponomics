import { createCatalog } from "./catalog";
// One import per box, sorted by file name.
import topps2026Series1BaseballHobby from "./2026-topps-series-1-baseball-hobby";
import pennantLeagueDemo from "./pennant-league-demo";

export const catalog = createCatalog(
  [
    // The first box is the default. Add new boxes below it, one per line.
    topps2026Series1BaseballHobby,
  ],
  [pennantLeagueDemo],
);
export const { defaultBox } = catalog;
export const demoBox = pennantLeagueDemo;
export * from "./types";
