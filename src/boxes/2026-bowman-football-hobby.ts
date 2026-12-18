import data from "../../data/boxes/2026-bowman-football-hobby.json";
import { datasetBox } from "./datasetBox";

export default datasetBox(data, {
  brand: "Bowman",
  wrapperTitle: "Bowman",
  groups: {
    Autograph: "Hit",
    "Paper veteran Yellow /275": "Parallel",
  },
});
