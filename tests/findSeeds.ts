// Prints seeds whose full box contains the cards tests/browser.mjs inspects.
import { catalog } from "../src/boxes";
import { engine, random } from "../src/engine";

const wanted = [
  [
    "2026-topps-allen-ginter-baseball-hobby",
    "RIP-162",
    "Shea Langeliers",
    "Rip Card",
  ],
  ["2026-topps-allen-ginter-baseball-hobby", "157", "Will Smith", "Base"],
  [
    "2026-topps-series-2-baseball-hobby",
    "91B2-KMC",
    "Kevin McGonigle",
    "1991 Topps Baseball Autograph",
  ],
  ["2025-panini-prizm-football-hobby", "1", "Cam Skattebo", "Emergent"],
];
console.log(
  JSON.stringify(
    wanted.map(([box, number, player, type]) => {
      const { open } = engine(catalog.get(box).model);
      for (let seed = 1; seed <= 20_000; seed++)
        if (
          open("box", random(seed))
            .flat()
            .some(
              (c) =>
                c.number === number &&
                c.player === player &&
                (type !== "Base" || c.parallel === "Base"),
            )
        )
          return { box, number, player, type, seed, plain: type === "Base" };
      throw Error("No seed opens " + box + " #" + number);
    }),
  ),
);
