import { readFileSync } from "node:fs";
import { importPrices } from "../pricing";
import { product } from "../model";
import Simulator from "../Simulator";
export default function Page() {
  const prices = importPrices(
    readFileSync("public/prices.csv", "utf8"),
    product.cards,
    "2026-12-18",
  );
  return <Simulator initial={prices} />;
}
