// Model-level access to the catalog in src/boxes. `hobby` and `product` name
// the default Topps box and the fictional demo.
import manifest from "../data/sources.json";
import { catalog as boxes, defaultBox, demoBox, validateModel } from "./boxes";

export {
  boxLayout,
  isBaseSlot,
  unresolved,
  type BonusPack,
  type Card,
  type Model,
  type PackPlan,
  type PackSource,
  type SlotRule,
} from "./boxes";
export const demo = "Demo · fictional data";
export const estimate = "Estimated pulls";

/** Checks a model that claims the source and version of a registered box. */
export function validate(input: unknown) {
  const m = validateModel(input);
  const known = boxes.bySku(m.sku).model;
  if (m.source !== known.source || m.version !== known.version)
    throw Error("Unrecognized model source or version");
  return m;
}
export const real = manifest;
export const hobby = defaultBox.model;
export const product = demoBox.model;
export const { knownCards, rateIndex } = defaultBox;
export const catalog = (sku: string) => boxes.bySku(sku).model;
