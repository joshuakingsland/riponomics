import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";
import { catalog, defaultBoxPrices, unresolved } from "../src/boxes";
import { isPlainBase } from "../src/badges";
import { opener } from "../src/engine";
import { defaultCosts } from "../src/pricing";
import type { SingleAlternative } from "../src/singleAlternative";

const sampleSize = 10000;
type PickOverride = {
  sourceBoxId: string;
  cardId: string;
  verifiedPriceCents?: number;
  variant?: string;
  ebayQuery?: string;
  note: string;
};
const picks: Record<string, PickOverride> = {
  "2026-topps-series-1-baseball-hobby": {
    sourceBoxId: "2026-topps-series-1-baseball-hobby",
    cardId: "S126-Home-Field-HA-3",
    variant: "Home Field",
    ebayQuery: "2026 Topps Series 1 Aaron Judge Home Field Advantage",
    note: "SCP exact comp $231.48. Recent sales $182-$300, mostly $220-$275.",
  },
  "2026-topps-series-2-baseball-hobby": {
    sourceBoxId: "2026-topps-series-2-baseball-hobby",
    cardId: "2026-topps-series-2-baseball-hobby-Autograph-or-relic-91B2-KGI",
    note: "Retained from audit at $160.00.",
  },
  "2026-topps-update-baseball-hobby-jumbo": {
    sourceBoxId: "2026-topps-series-2-baseball-hobby",
    cardId: "2026-topps-series-2-baseball-hobby-Autograph-or-relic-91B2-JM",
    variant: "1991 Topps Baseball Autograph",
    ebayQuery: "2026 Topps Series 2 Jacob Misiorowski 1991 Autograph",
    note: "SCP guide $400. Raw sales mostly $320-$450.",
  },
  "2026-topps-chrome-update-baseball-hobby": {
    sourceBoxId: "2026-topps-chrome-update-baseball-hobby",
    cardId: "2026-topps-chrome-update-baseball-hobby-Major-League-Minis-MM-8",
    note: "Retained from audit at $464.00.",
  },
  "2026-bowman-chrome-baseball-hobby": {
    sourceBoxId: "2026-bowman-chrome-baseball-hobby",
    cardId:
      "2026-bowman-chrome-baseball-hobby-Crystallized-Gold-Refractor-50-BWC-16",
    note: "Retained from audit at $578.51.",
  },
  "2026-topps-allen-ginter-baseball-hobby": {
    sourceBoxId: "2026-topps-allen-ginter-baseball-hobby",
    cardId:
      "2026-topps-allen-ginter-baseball-hobby-Autograph-relic-rip-or-printing-plate-RIP-139",
    note: "Retained from audit at $190.00.",
  },
  "2026-topps-chrome-football-hobby": {
    sourceBoxId: "2026-topps-chrome-football-hobby",
    cardId: "2026-topps-chrome-football-hobby-Autograph-RVA-FM",
    note: "Retained from audit at $567.00.",
  },
  "2025-panini-prizm-football-hobby": {
    sourceBoxId: "2025-panini-national-treasures-football-hobby",
    cardId:
      "2025-panini-national-treasures-football-hobby-Rookie-Patch-Autographs-171",
    variant: "Rookie Patch Autograph /99",
    ebayQuery:
      "2025 Panini National Treasures Shedeur Sanders Rookie Patch Autograph",
    note: "SCP guide and 2026-06-23 sale $738.88. Dataset uses a $207 tier estimate.",
    verifiedPriceCents: 73888,
  },
  "2026-bowman-football-hobby": {
    sourceBoxId: "2026-bowman-football-hobby",
    cardId: "2026-bowman-football-hobby-Autograph-BCA-CWI",
    note: "Retained from audit at $500.00.",
  },
  "2026-27-topps-hoops-basketball-hobby": {
    sourceBoxId: "2026-27-topps-hoops-basketball-hobby",
    cardId: "2026-27-topps-hoops-basketball-hobby-Autograph-HS-DH",
    note: "Retained from audit at $200.00.",
  },
  "2026-27-upper-deck-series-1-hockey-hobby": {
    sourceBoxId: "2026-27-upper-deck-series-1-hockey-hobby",
    cardId: "2026-27-upper-deck-series-1-hockey-hobby-Outburst-Silver-201",
    note: "Retained from audit at $140.37.",
  },
  "2025-panini-national-treasures-football-hobby": {
    sourceBoxId: "2025-panini-national-treasures-football-hobby",
    cardId:
      "2025-panini-national-treasures-football-hobby-Rookie-Patch-Autographs-161",
    variant: "Rookie Patch Autograph /99",
    ebayQuery:
      "2025 Panini National Treasures Tyler Shough Rookie Patch Autograph",
    note: "SCP guide and 2026-03-06 sale $2,600.00. Dataset uses a $207 tier estimate.",
    verifiedPriceCents: 260000,
  },
  "2025-topps-dynasty-baseball-hobby": {
    sourceBoxId: "2025-topps-dynasty-baseball-hobby",
    cardId:
      "2025-topps-dynasty-baseball-hobby-Dynasty-Sponsor-Patch-Autograph-Cards-DASP-AJ",
    note: "Retained from audit at $3,044.07.",
  },
  "2025-26-panini-prizm-basketball-hobby": {
    sourceBoxId: "2025-26-panini-prizm-basketball-hobby",
    cardId: "2025-26-panini-prizm-basketball-hobby-Base-Prizms-Gold-71",
    note: "Retained from audit at $255.00.",
  },
  "2025-bowman-draft-baseball-hobby": {
    sourceBoxId: "2026-bowman-chrome-baseball-hobby",
    cardId:
      "2026-bowman-chrome-baseball-hobby-Crystallized-Orange-Refractor-25-BWC-2",
    variant: "Crystallized Orange Refractor /25",
    ebayQuery:
      "2026 Bowman Chrome JJ Wetherholt Crystallized Orange Refractor /25",
    note: "SCP guide $983.25. December 2026 sales $950-$999.99.",
  },
  "2026-topps-chrome-baseball-hobby": {
    sourceBoxId: "2026-topps-chrome-baseball-hobby",
    cardId:
      "2026-topps-chrome-baseball-hobby-Orange-Refractor-74",
    note: "SCP ungraded guide 2026-12-21 $472.50.",
  },
  "2026-bowman-baseball-hobby": {
    sourceBoxId: "2026-bowman-baseball-hobby",
    cardId:
      "2026-bowman-baseball-hobby-Chrome-Prospect-Autograph-Orange-X-Fractor-25-CPA-KAN",
    note: "SCP ungraded guide 2026-12-21 $370.00.",
  },
  "2026-topps-heritage-baseball-hobby": {
    sourceBoxId: "2026-topps-heritage-baseball-hobby",
    cardId:
      "2026-topps-heritage-baseball-hobby-Real-One-Autograph-Red-Ink-ROA-RS",
    note: "SCP ungraded guide 2026-12-21 $184.27.",
  },
  "2025-topps-chrome-football-hobby": {
    sourceBoxId: "2025-topps-chrome-football-hobby",
    cardId:
      "2025-topps-chrome-football-hobby-Base-Autograph-Orange-Lava-Refractor-BA-JSN",
    note: "SCP ungraded guide 2026-12-21 $396.00.",
  },
};

async function main() {
  const data: Record<string, SingleAlternative> = {};
  for (const box of catalog.boxes) {
    const pick = picks[box.id];
    assert(pick, box.id);
    const source = catalog.get(pick.sourceBoxId);
    assert.equal(source.id, pick.sourceBoxId);
    assert.equal(source.sport, box.sport);
    const card = source.knownCards.find((c) => c.id === pick.cardId);
    assert(card, pick.cardId);
    assert(!source.genericCards && !isPlainBase(card));
    assert.notEqual(card.parallel, unresolved);
    const prices = defaultBoxPrices(box);
    const datasetPrice = (source === box ? prices : defaultBoxPrices(source))[
      card.id
    ].cents;
    const price = pick.verifiedPriceCents ?? datasetPrice;
    assert(price > 0);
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
    variant = pick.variant ?? variant;
    const setName = source.setName.replace(
      / (Baseball|Football|Basketball|Hockey)$/,
      "",
    );
    const ebayQuery =
      pick.ebayQuery ??
      [setName, card.player, variant]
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
    if (pick.verifiedPriceCents === undefined)
      assert.equal(data[box.id].priceCents, datasetPrice);
  }
  console.table(
    catalog.boxes.map((box) => {
      const s = data[box.id];
      return {
        box: box.id,
        pick: s.player + " " + s.variant,
        source: s.sourceBoxId,
        single: "$" + (s.priceCents / 100).toFixed(2),
        beatsBoxPct: s.beatsBoxPct,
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
