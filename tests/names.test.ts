import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { catalog } from "../src/boxes";

/** True for "A/A" or "A / a / A", but not for "A/B" or "A/B/A". */
function isRepeated(value: string) {
  const parts = value.split("/").map((p) => p.trim().toLowerCase());
  return parts.length > 1 && new Set(parts).size === 1;
}

/** Every string in a JSON value with its path, since some files key by number. */
function* strings(value: unknown, path = ""): Generator<[string, string]> {
  if (typeof value === "string") yield [path, value];
  else if (value && typeof value === "object")
    for (const [key, child] of Object.entries(value))
      yield* strings(child, path + "/" + key);
}

test("only full repeats count as duplicate names", () => {
  for (const name of [
    "Tai Felton/Tai Felton",
    "Minnesota Vikings / minnesota vikings / Minnesota Vikings",
  ])
    assert(isRepeated(name), name);
  for (const name of [
    "Tai Felton",
    "Shohei Ohtani/Aaron Judge",
    "Freddie Freeman / Mookie Betts / Shohei Ohtani",
    "New York Mets / Philadelphia Phillies / New York Mets",
    "2026/27 Topps Hoops Basketball",
  ])
    assert(!isRepeated(name), name);
});

test("no card or photo in any box repeats one player or team name", () => {
  const repeated: string[] = [];
  for (const box of catalog.all) {
    for (const card of [...box.model.cards, ...box.knownCards])
      for (const name of [card.player, card.team])
        if (isRepeated(name)) repeated.push(`${card.id}: ${name}`);
    for (const sample of box.artwork.samples)
      if (isRepeated(sample.player))
        repeated.push(`${box.id} artwork ${sample.id}: ${sample.player}`);
  }
  assert.deepEqual(repeated, []);
});

test("no source data file repeats one player or team name", () => {
  const files = [
    ...readdirSync("data/boxes").map((f) => "data/boxes/" + f),
    "data/artwork.json",
    "data/box-artwork.json",
    "data/hobby-checklist.json",
    "data/pennant.json",
    "data/topps-base.json",
  ].filter((f) => f.endsWith(".json"));
  const repeated: string[] = [];
  for (const file of files)
    for (const [path, value] of strings(JSON.parse(readFileSync(file, "utf8"))))
      // Pack rates such as "12/12" are numbers, not names.
      if (/\p{L}/u.test(value) && isRepeated(value))
        repeated.push(`${file}${path}: ${value}`);
  assert.deepEqual(repeated, []);
});
