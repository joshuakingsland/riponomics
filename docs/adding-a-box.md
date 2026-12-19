# Adding a box

One box is one file. Adding it takes three steps:

1. Create `src/boxes/<id>.ts` with `export default defineBox({ ... })`.
2. Register it in `src/boxes/index.ts`: one import and one line in the list. Keep the Topps Series 1 Hobby box first, because the first box is the default.
3. Run `npm run validate && npm test && npm run typecheck`.

The dropdown, sport filter, odds, artwork coverage, price template, guide page, batch worker and offline build all read the catalog. None of them need changes.

| What                       | Where                                                     |
| -------------------------- | --------------------------------------------------------- |
| Box definition             | `src/boxes/<id>.ts` (file name must equal `id`)           |
| Large checklists, optional | `data/<id>.json`, imported by the box file                |
| Card images, optional      | `public` + `artwork.path` + `<card id>.<ext>`             |
| Price template, optional   | `public/<name>.csv` or a subfolder                        |
| Schema (source of truth)   | `boxSchema` in `src/boxes/types.ts`, type `BoxDefinition` |

## From a verified dataset

The boxes in `data/boxes/<id>.json` have no checklist, only box contents and selected rates. Their box file imports the JSON and adds what it does not hold: the brand, a short pack title and a group for every variant.

```ts
// src/boxes/2026-topps-chrome-football-hobby.ts
import data from "../../data/boxes/2026-topps-chrome-football-hobby.json";
import { datasetBox } from "./datasetBox";

export default datasetBox(data, {
  brand: "Topps",
  wrapperTitle: "Chrome",
  groups: { Autograph: "Hit", Refractor: "Parallel" },
});
```

`datasetBox()` reads everything else from the JSON, so never repeat a value in the box file. Use the group `"Other"` when the dataset does not say what kind of card a variant is. The price template must be `public/price-templates/<id>.csv`.

### Parallel expansions

When a parallel covers the same cards as another variant, list it once under the optional `parallelExpansions` key instead of repeating every card:

```json
{
  "sourceParallel": "Base",
  "targetParallel": "Gold Refractor /50",
  "idPrefix": "<box id>-Gold-Refractor-",
  "serial": 50,
  "numberMin": 1,
  "numberMax": 200,
  "defaultUsd": 12.5,
  "defaultSamples": 5,
  "defaultProvenance": "Gold Refractor tier median"
}
```

Each source card in the optional number range gets a copy with the ID `idPrefix` + card number, unless the target variant already lists that number. The target still needs a weight in `model.slots` and a group in the box file. Cards without an entry in `data/box-prices.json` use `defaultUsd`. It applies to the whole variant, so entries that share a target must agree on it. Cards without a photo show a typographic placeholder.

## Example

```ts
import checklist from "../../data/2026-example-football-hobby.json";
import { ratedPool } from "./ratedPool";
import { defineBox, type Rate } from "./types";

const setId = "EX26";
const packsPerBox = 12;
const rates: Rate[] = [
  { name: "Silver", group: "Parallel", denominator: 6 },
  { name: "Gold", group: "Parallel", denominator: 120, serial: 50 },
  {
    name: "Rookie Ink",
    group: "Hit",
    denominator: 24,
    checklist: "ROOKIE INK",
  },
];
const { cardPool, slots } = ratedPool({
  setId,
  checklist, // { "BASE": { "1": ["Player", "Team", "Optional detail"] }, "ROOKIE INK": { ... } }
  baseSection: "BASE",
  rates,
  packsPerBox,
});

export default defineBox({
  id: "2026-example-football-hobby",
  name: "2026 Example Football Hobby",
  year: 2026,
  brand: "Example",
  sport: "football",
  format: "Hobby Box",
  setId,
  version: "0.1.0",
  marketPrice: {
    amount: 199.95,
    currency: "USD",
    url: "https://example.com/box",
    date: "2026-12-18",
  },
  packsPerBox,
  cardsPerPack: 8,
  packRules: {
    slots: [...Array<string>(6).fill("Base"), "Feature", "Base"],
    guarantee: { index: 7, count: 1, slot: "Hit" },
  },
  odds: { slots, rates },
  cardPool,
  artwork: { samples: [] },
  sources: [
    {
      id: "odds",
      url: "https://example.com/odds.pdf",
      location: "p. 1",
      fact: "Published Hobby odds.",
    },
  ],
  reviewed: "2026-12-18",
});
```

```ts
// src/boxes/index.ts
import example2026FootballHobby from "./2026-example-football-hobby";
// ...
    topps2026Series1BaseballHobby,
    example2026FootballHobby,
```

## Fields

Objects are strict: an unknown key is an error. Strings are trimmed and cannot be empty. URLs must be `https`. Dates are `YYYY-MM-DD`.

### Required

| Field             | Type                                                                                                              | Meaning                                                                                            |
| ----------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `id`              | `string`, `/^[a-z0-9]+(-[a-z0-9]+)*$/`                                                                            | Unique slug                                                                                        |
| `name`            | `string`                                                                                                          | Name in the dropdown                                                                               |
| `year`            | `int`, 1900–2100                                                                                                  |                                                                                                    |
| `brand`           | `string`                                                                                                          | Also the default pack title                                                                        |
| `sport`           | `"baseball" \| "football" \| "basketball" \| "hockey" \| "multisport" \| "racing"`                                |                                                                                                    |
| `format`          | `string`                                                                                                          | Such as `"Hobby Box"`. A trailing " Box" is dropped in phrases such as "Hobby rate"                |
| `setId`           | `string`, Letters, digits, hyphens                                                                                | Prefix of every card ID                                                                            |
| `version`         | `string`                                                                                                          | Change it whenever cards or odds change. Saved sessions replay only on the same version            |
| `marketPrice`     | `{ amount: number; currency: "USD"; url?: string; retailer?: string; date: string; note?: string }`               | Dollars, above 0, at most two decimals. Needs a `url` or a `retailer`. Sets the starting box price |
| `packsPerBox`     | `int`, 1–100                                                                                                      | Regular packs only                                                                                 |
| `cardsPerPack`    | `int`, 1–100                                                                                                      |                                                                                                    |
| `packRules.slots` | `string[]`                                                                                                        | Slot name for each card position. Length must equal `cardsPerPack`                                 |
| `odds.slots`      | `Record<string, Record<string, number>>`                                                                          | For each slot, variant name to probability. Each slot must sum to 1                                |
| `odds.rates`      | `Rate[]`                                                                                                          | Published ratios, shown to the user. May be `[]`                                                   |
| `cardPool`        | `Card[]`, at least 1                                                                                              | Every card that can be pulled                                                                      |
| `artwork.samples` | `ArtworkSample[]`                                                                                                 | May be `[]`                                                                                        |
| `sources`         | `{ id: string; title?: string; url: string; location: string; denominator?: string; fact: string }[]`, at least 1 | Evidence. The first `fact` opens the format details                                                |
| `reviewed`        | date                                                                                                              | When the sources were last checked                                                                 |

### Optional

| Field                  | Type                                                                                                  | Default                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `setName`              | `string`                                                                                              | `name`. Product name without the format, used in headings and shared text                                      |
| `sku`                  | `string`                                                                                              | `id`. Must be unique. Saved sessions are stored under it                                                       |
| `region`               | `string`                                                                                              | None                                                                                                           |
| `defaultPrices`        | `{ box?: number; pack?: number }` in dollars                                                          | Box: `marketPrice.amount`. Pack: box price ÷ `packsPerBox`                                                     |
| `bonusPacks`           | `BonusPack[]`, up to 20                                                                               | None                                                                                                           |
| `unmodeledBonusPacks`  | `{ name: string; packsPerBox: int; cardsPerPack?: int }[]`                                            | None. Shown as "not simulated"                                                                                 |
| `packRules.guarantee`  | `{ index: int; count: int; slot: string }`                                                            | None. In `count` random packs, position `index` (from 0) uses `slot`                                           |
| `packRules.rules`      | `SlotRule[]`, up to 100                                                                               | None                                                                                                           |
| `packRules.uniqueBase` | `boolean`                                                                                             | `false`. When true, base cards do not repeat within a box                                                      |
| `packRules.plainBonus` | `string[][]`                                                                                          | None. Unnamed bonus packs. Prefer `bonusPacks`                                                                 |
| `artwork.path`         | `string`, such as `"/card-art/"`                                                                      | `"/card-art/"`                                                                                                 |
| `artwork.goldSerial`   | `int`                                                                                                 | None. Print run shown on "Gold" frames                                                                         |
| `artwork.cardLabel`    | `string`                                                                                              | The year                                                                                                       |
| `artwork.wrapper`      | `{ title: string; subtitle: string }`                                                                 | Brand and format. Keep the title short                                                                         |
| `priceTemplateUrl`     | `string`, such as `"/example-prices.csv"`                                                             | The app generates a template from the first 10 cards                                                           |
| `odds.groups`          | `Record<string, "Parallel" \| "Insert" \| "Hit" \| "Other">`                                          | None. Groups of variants without a published rate                                                              |
| `odds.provenance`      | `"official-odds-sheet" \| "mixed-official-and-guarantee" \| "box-guarantee-derived"`                  | None. Shown in the guide                                                                                       |
| `odds.guarantees`      | `{ slot: string; count: int; basis: "box" \| "average"; meanPerPack: string }[]`                      | None. Advertised box contents, shown in the guide                                                              |
| `genericCards`         | `boolean`                                                                                             | `false`. The pool has one unnamed card per variant, so players, numbers, checklist and artwork are hidden      |
| `modelSource`          | `string`                                                                                              | First source ID. Must match a source                                                                           |
| `featuredPlayer`       | `string`                                                                                              | First player. Initial Chase target                                                                             |
| `notes`                | `{ disclaimer?, coverage?, excluded?, derived?, openQuestions?: string; details?, guide?: string[] }` | Generated text. `derived` and `openQuestions` are hidden when absent                                           |
| `demo`                 | `boolean`                                                                                             | `false`. Only for the fictional demo, which is registered separately and needs no `marketPrice` or source URLs |

### Nested types

```ts
type Card = {
  id: string; // "<setId>-<variant>-<number>", unique
  number: string;
  player: string; // join several subjects with " / "
  team: string;
  subset: string;
  parallel: string; // variant name, "Base" for base cards
  serial: number | null; // print run
};
type Rate = {
  name: string; // equals Card.parallel
  group: "Parallel" | "Insert" | "Hit" | "Other";
  denominator: number; // N in 1:N packs, at least 1
  checklist?: string; // section for ratedPool(), default baseSection
  serial?: number;
  oddsPage?: number;
  checklistPage?: number;
};
type BonusPack = {
  id: string;
  name: string;
  packsPerBox: number; // 1–100
  cardsPerPack: number; // equals slots.length
  slots: string[];
  rules?: SlotRule[];
  includedInBox: boolean; // false keeps the configuration but never opens it
};
type SlotRule = {
  name: string;
  slot: string; // a slot without base cards
  probability: number; // per pack, above 0 and up to 1
  replacement: "replace-base" | "dedicated"; // take a base position, or add a card
};
type ArtworkSample = {
  id: string; // card ID and file name
  player: string; // must equal the card's player
  ext: string; // webp, jpg, png or avif
  landscape: boolean;
  source?: string;
  asset?: string;
  alternate?: boolean; // marks a repeated ID
};
```

Base images need IDs of the form `<setId>-Base-<number>`, with no hyphen in `setId`. Variants of the same player then borrow them inside a simulated frame. The sample ID `box` is reserved for a product photo, which the app does not show.

## Choosing odds

`ratedPool()` covers a checklist plus 1:N pack rates. It returns `cardPool` and the slots `Base`, `Feature` and `Hit`.

- Parallels and inserts share `featureSlots` positions per pack (default 1). `packRules.slots` must contain `"Feature"` that many times. Raise it when the rates add up to 1 or more per pack.
- Hits share `guaranteedHits` per box (default 1). Use the same number for `guarantee.count`. Use 0, and no `guarantee`, when a box guarantees no hit.
- Any share of the hits that the rates leave over becomes an unidentified "Other auto or relic" card. `ratedPool()` throws when hit rates exceed the guarantee.
- A `guarantee` fills at most one position per pack. For boxes with more hits than packs, put a hit slot directly in `packRules.slots` and write `odds.slots` by hand.

Use every slot you define, and define every slot you use. Never copy rates between formats. If a bonus pack has no published odds, list it under `unmodeledBonusPacks` instead of guessing.

## What gets checked

`defineBox()` runs when the catalog loads, so a bad box fails every command with its ID in the message. It checks:

- the types above, unique card, rate, bonus pack and source IDs
- that slots exist, sum to 1, are all used, and only name variants with cards
- that every variant can be pulled and every rate has cards
- pack size, guarantee position, bonus pack size, and enough base positions for `replace-base` rules
- enough base cards when `uniqueBase` is on

`createCatalog()` rejects repeated box IDs and SKUs. `scripts/validate.ts` then loops over every registered box and checks:

- every box file is registered and named after its ID
- the opened layout matches `packsPerBox`, `cardsPerPack` and `bonusPacks`
- each rate gives a probability above 0 in a full box
- `reviewed` and `marketPrice.date` are not in the future
- the price template exists and imports against the box's cards
- each artwork sample names the right player and its image exists

These checks cannot tell whether the odds match the published ones. Compare them with the source yourself.
