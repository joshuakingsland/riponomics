import data from "../../data/boxes/2025-panini-prizm-football-hobby.json";
import { datasetBox } from "./datasetBox";

export default datasetBox(data, {
  brand: "Panini",
  wrapperTitle: "Prizm",
  groups: {
    Autograph: "Hit",
    "Numbered Prizm": "Parallel",
    "Base Prizm": "Parallel",
    "Rookie Prizm": "Parallel",
    "Insert or insert parallel": "Insert",
  },
});
