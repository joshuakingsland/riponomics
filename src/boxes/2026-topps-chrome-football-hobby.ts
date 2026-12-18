import data from "../../data/boxes/2026-topps-chrome-football-hobby.json";
import { datasetBox } from "./datasetBox";

export default datasetBox(data, {
  brand: "Topps",
  wrapperTitle: "Chrome",
  groups: {
    Autograph: "Hit",
    Refractor: "Parallel",
  },
});
