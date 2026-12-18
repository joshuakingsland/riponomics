import data from "../../data/boxes/2026-27-upper-deck-series-1-hockey-hobby.json";
import { datasetBox } from "./datasetBox";

export default datasetBox(data, {
  brand: "Upper Deck",
  wrapperTitle: "Series 1",
  groups: {
    "Young Guns": "Other",
    "Outburst Silver": "Other",
    "UD Canvas": "Other",
  },
});
