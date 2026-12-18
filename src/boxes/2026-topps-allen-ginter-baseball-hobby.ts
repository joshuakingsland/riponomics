import data from "../../data/boxes/2026-topps-allen-ginter-baseball-hobby.json";
import { datasetBox } from "./datasetBox";

export default datasetBox(data, {
  brand: "Topps",
  wrapperTitle: "Ginter",
  groups: {
    "Autograph, relic, rip or printing plate": "Hit",
    "Silver Portrait": "Other",
  },
});
