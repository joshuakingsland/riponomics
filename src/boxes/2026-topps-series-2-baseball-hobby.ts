import data from "../../data/boxes/2026-topps-series-2-baseball-hobby.json";
import { datasetBox } from "./datasetBox";

export default datasetBox(data, {
  brand: "Topps",
  wrapperTitle: "Series 2",
  groups: {
    "Autograph or relic": "Hit",
    "Rainbow Foil": "Parallel",
    "Silver Pack": "Other",
  },
});
