import { createCatalog } from "./catalog";
// One import per box, sorted by file name.
import paniniPrizm2025FootballHobby from "./2025-panini-prizm-football-hobby";
import toppsChrome2025FootballHobby from "./2025-topps-chrome-football-hobby";
import toppsHoops202627BasketballHobby from "./2026-27-topps-hoops-basketball-hobby";
import upperDeck202627Series1HockeyHobby from "./2026-27-upper-deck-series-1-hockey-hobby";
import bowman2026BaseballHobby from "./2026-bowman-baseball-hobby";
import bowmanChrome2026BaseballHobby from "./2026-bowman-chrome-baseball-hobby";
import bowman2026FootballHobby from "./2026-bowman-football-hobby";
import toppsAllenGinter2026BaseballHobby from "./2026-topps-allen-ginter-baseball-hobby";
import toppsChrome2026BaseballHobby from "./2026-topps-chrome-baseball-hobby";
import toppsChrome2026FootballHobby from "./2026-topps-chrome-football-hobby";
import toppsChromeUpdate2026BaseballHobby from "./2026-topps-chrome-update-baseball-hobby";
import toppsHeritage2026BaseballHobby from "./2026-topps-heritage-baseball-hobby";
import topps2026Series1BaseballHobby from "./2026-topps-series-1-baseball-hobby";
import topps2026Series2BaseballHobby from "./2026-topps-series-2-baseball-hobby";
import stadiumClub from "./2026-topps-stadium-club-football-hobby";
import topps2026UpdateBaseballHobbyJumbo from "./2026-topps-update-baseball-hobby-jumbo";
import nationalTreasures from "./2025-panini-national-treasures-football-hobby";
import dynasty from "./2025-topps-dynasty-baseball-hobby";
import prizmBasketball from "./2025-26-panini-prizm-basketball-hobby";
import bowmanDraft from "./2025-bowman-draft-baseball-hobby";
import pennantLeagueDemo from "./pennant-league-demo";

export const catalog = createCatalog(
  [
    // The first box is the default. Add new boxes below it, one per line.
    topps2026Series1BaseballHobby,
    topps2026Series2BaseballHobby,
    topps2026UpdateBaseballHobbyJumbo,
    toppsChrome2026BaseballHobby,
    toppsChromeUpdate2026BaseballHobby,
    bowman2026BaseballHobby,
    bowmanChrome2026BaseballHobby,
    toppsHeritage2026BaseballHobby,
    toppsAllenGinter2026BaseballHobby,
    toppsChrome2026FootballHobby,
    toppsChrome2025FootballHobby,
    paniniPrizm2025FootballHobby,
    bowman2026FootballHobby,
    toppsHoops202627BasketballHobby,
    upperDeck202627Series1HockeyHobby,
    nationalTreasures,
    dynasty,
    prizmBasketball,
    bowmanDraft,
    stadiumClub,
  ],
  [pennantLeagueDemo],
);
export const { defaultBox } = catalog;
export const demoBox = pennantLeagueDemo;
export * from "./types";
export { defaultBoxPrices } from "./marketPrices";
