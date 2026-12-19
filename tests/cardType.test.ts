import test from "node:test";
import assert from "node:assert/strict";
import { catalog, unresolved } from "../src/boxes";
import {
  printRun,
  cardGroupLabel,
  cardTypeLabel,
  cardTypeName,
  cardTypeWithRun,
} from "../src/cardType";

const label = (parallel: string, subset: string) =>
  cardTypeLabel({ parallel, subset });
const ginterSlot = "Autograph, relic, rip or printing plate";

test("the subset names the type of a catch-all or Base parallel", () => {
  for (const [parallel, subset, expected] of [
    [ginterSlot, "Rip Card", "Rip Card"],
    [ginterSlot, "Full-Size Relic A", "Full-Size Relic A"],
    [
      "Autograph or relic",
      "1991 Topps Baseball Relic",
      "1991 Topps Baseball Relic",
    ],
    ["Insert or insert parallel", "Emergent", "Emergent"],
    ["Autograph", "Hoops Signs", "Hoops Signs"],
    ["Base", "Dynasty Autograph Patch", "Dynasty Autograph Patch"],
    ["Base", "Rookie", "Rookie"],
    ["Base", "Base set", "Base"],
    ["Base", "Base", "Base"],
    [unresolved, "Unmodeled hit", "Unmodeled hit"],
    // Series 1 group names say less than the parallel.
    ["Real One Relic", "Hit", "Real One Relic"],
    ["Rainbow Foil", "Parallel", "Rainbow Foil"],
    ["1991 Topps", "Insert", "1991 Topps"],
    // A subset must not hide the color, the finish or a signature.
    ["Gold", "Rookie", "Gold"],
    ["Refractor", "Base", "Refractor"],
    ["Printing Plates", "Base", "Printing Plates"],
    ["Silver", "Dynasty Autograph Patch", "Dynasty Autograph Patch Silver"],
    [
      "Prospect Gold Refractor /50",
      "Chrome Prospects",
      "Prospect Gold Refractor /50",
    ],
    [
      "Dynasty Autograph Patch Cards Design B Silver",
      "Dynasty Autograph Patch Cards Design B",
      "Dynasty Autograph Patch Cards Design B Silver",
    ],
    ["Autograph", "First Pitch", "Autograph"],
  ])
    assert.equal(label(parallel, subset), expected, `${parallel} | ${subset}`);
});

test("no card in any box shows a slot name or an empty label", () => {
  for (const box of catalog.boxes)
    for (const card of box.model.cards) {
      const shown = cardTypeLabel(card);
      assert(shown.trim(), card.id);
      assert.doesNotMatch(shown, /\bor\b.*(relic|plate|parallel)/i, card.id);
    }
});

test("print runs appear once", () => {
  const box = catalog.get("2026-bowman-chrome-baseball-hobby");
  const card = box.knownCards.find((c) => c.parallel === "Refractor /499")!;
  assert.equal(card.serial, 499);
  assert.equal(cardTypeName(card), "Refractor");
  assert.equal(cardTypeWithRun(box, card), "Refractor /499");
});

test("every catalog card displays its run exactly once or keeps its original label", () => {
  for (const box of catalog.boxes)
    for (const card of box.model.cards) {
      const run = printRun(box, card);
      const shown = cardTypeWithRun(box, card);
      if (!run) assert.equal(shown, cardTypeLabel(card), card.id);
      else {
        assert.ok(shown.endsWith(" /" + run), card.id);
        assert.deepEqual(shown.match(/\/\d+\b/g), ["/" + run], card.id);
      }
    }
});

test("chase groups list distinct runs once under the original type key", () => {
  const box = catalog.get("2025-26-panini-prizm-basketball-hobby");
  const type = "Sensational Signatures Prizms Orange Pulsar";
  assert.equal(cardGroupLabel(box, type), type + " /99, /149");
});
