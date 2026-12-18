import data from "../../data/boxes/2026-bowman-chrome-baseball-hobby.json";
import { datasetBox } from "./datasetBox";

export default datasetBox(data, {
  brand: "Bowman",
  wrapperTitle: "Chrome",
  groups: {
    Autograph: "Hit",
    "Refractor /499": "Parallel",
  },
});
