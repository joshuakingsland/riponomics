import data from "../../data/boxes/2026-27-topps-hoops-basketball-hobby.json";
import { datasetBox } from "./datasetBox";

export default datasetBox(data, {
  brand: "Topps",
  wrapperTitle: "Hoops",
  groups: {
    Autograph: "Hit",
    Rainbow: "Parallel",
    "Pixel Burst": "Other",
  },
});
