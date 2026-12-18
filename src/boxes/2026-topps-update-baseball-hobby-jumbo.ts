import data from "../../data/boxes/2026-topps-update-baseball-hobby-jumbo.json";
import { datasetBox } from "./datasetBox";

export default datasetBox(data, {
  brand: "Topps",
  wrapperTitle: "Update",
  groups: {
    Autograph: "Hit",
    Relic: "Hit",
    "Rainbow Foil": "Parallel",
    "Gold /2026": "Parallel",
    "Silver Pack": "Other",
  },
});
