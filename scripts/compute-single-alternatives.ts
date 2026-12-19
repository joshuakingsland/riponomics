import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";
import {
  catalog,
  defaultBoxPrices,
  unresolved,
  type Box,
  type Card,
} from "../src/boxes";
import { isPlainBase } from "../src/badges";
import { opener } from "../src/engine";
import { defaultCosts } from "../src/pricing";
import type { SingleAlternative } from "../src/singleAlternative";

const sampleSize = 10000;
const hits = /auto|relic|patch|signature|material|rip card/i;
function eligible(box: Box, c: Card) {
  if (
    box.genericCards ||
    isPlainBase(c) ||
    c.parallel === unresolved ||
    !c.player.trim() ||
    /^(unknown|other|tbd|unresolved)\b/i.test(c.player)
  )
    return false;
  return (
    c.serial !== null ||
    hits.test(c.subset + " " + c.parallel) ||
    box.groupOf(c.parallel) === "Insert" ||
    /Outburst Silver|Young Guns|UD Canvas|Heavy Lumber|Home Field|All Aces|All Kings|Major League Minis/i.test(
      c.parallel,
    )
  );
}
const pools = catalog.boxes.map((box) => {
  const prices = defaultBoxPrices(box);
  const cards = box.knownCards
    .filter((c) => prices[c.id]?.cents > 0 && eligible(box, c))
    .map((card) => ({ box, card, price: prices[card.id].cents }));
  return { box, prices, cards };
});

function select(pool: (typeof pools)[number]) {
  const { box, cards } = pool;
  const target = box.startingPrices.box;
  const local = cards.filter(
    (c) => c.price >= target * 0.6 && c.price <= target * 1.5,
  );
  const candidates = local.length
    ? local
    : pools
        .filter((p) => p.box !== box && p.box.sport === box.sport)
        .flatMap((p) => p.cards);
  // Allow up to two percentage points of distance for a premium hit.
  function score({ card, price }: (typeof cards)[number]) {
    const ratio = price / target;
    const premium =
      card.serial ||
      hits.test(card.subset + " " + card.parallel) ||
      /Heavy Lumber|Home Field|All Kings/.test(card.parallel);
    return (
      Math.abs(1 - ratio) +
      (ratio < 0.75 || ratio > 1.3 ? 1 : 0) +
      (premium ? 0 : 0.02)
    );
  }
  assert(candidates.length, box.id);
  return candidates.sort((a, b) => score(a) - score(b))[0];
}

async function main() {
  const data: Record<string, SingleAlternative> = {};
  for (const pool of pools) {
    const { box, prices } = pool;
    const { box: source, card, price } = select(pool);
    assert(source.model.cards.some((c) => c.id === card.id));
    assert.equal(defaultBoxPrices(source)[card.id].cents, price);
    const rip = opener(
      box.model,
      prices,
      { ...defaultCosts, price: box.startingPrices.box },
      42,
    );
    let below = 0;
    for (let i = 0; i < sampleSize; i++)
      if (rip("box").result.net < price) below++;
    const beatsBoxPct =
      below === sampleSize
        ? 99.99
        : Math.min(99.9, Math.round((below * 1000) / sampleSize) / 10);
    let variant = / or |,/.test(card.parallel) ? card.subset : card.parallel;
    if (card.parallel === "Autograph" && !/^Base|^Autograph/.test(card.subset))
      variant = card.subset + " Auto";
    variant = variant.replace(/^Base Prizms /, "Prizm ").replace(/ Cards$/, "");
    if (card.serial && !variant.includes("/" + card.serial))
      variant += " /" + card.serial;
    const setName = source.setName.replace(
      / (Baseball|Football|Basketball|Hockey)$/,
      "",
    );
    const ebayQuery = [setName, card.player, variant]
      .join(" ")
      .replace(/ & | \/ /g, " ")
      .replace(/(\d{4})\/(\d{2})/, "$1-$2");
    data[box.id] = {
      sourceBoxId: source.id,
      sameBox: box === source,
      cardId: card.id,
      player: card.player,
      variant,
      setName,
      priceCents: price,
      ebayQuery,
      sampleSize,
      beatsBoxPct,
    };
  }
  console.table(
    pools.map(({ box }) => {
      const s = data[box.id];
      return {
        box: box.id,
        cost: box.startingPrices.box / 100,
        query: s.ebayQuery,
        single: s.priceCents / 100,
        same: s.sameBox,
        pct: s.beatsBoxPct,
      };
    }),
  );
  const path = "src/singleAlternative.ts";
  const prefix = readFileSync(path, "utf8").split(
    "export const singleAlternatives",
  )[0];
  writeFileSync(
    path,
    await format(
      prefix +
        "export const singleAlternatives: Readonly<Record<string, SingleAlternative>> = " +
        JSON.stringify(data),
      { parser: "typescript" },
    ),
  );
}
void main();
