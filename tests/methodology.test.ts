import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { catalog } from "../src/boxes";

const guide = readFileSync("src/app/how-it-works/page.tsx", "utf8").replace(/\s+/g, " ");

test("Methodology explains price coverage and image ownership", () => {
  const notes = catalog.boxes.map((box) => box.notes);
  assert.doesNotMatch(
    guide + JSON.stringify(notes),
    /artwork is original|remain unavailable|no sold card prices|no resale projections|no artwork or resale/i,
  );
  assert.match(guide, /SportsCardsPro direct comps.*modeled estimates/);
  assert.match(guide, /respective trademark and copyright owners/);
  assert.match(guide, /Riponomics is not affiliated with or endorsed by them/);
});

test("research notes are collapsed by default", () => {
  assert.match(
    guide,
    /<details> <summary>Open questions \(research notes\)<\/summary> <p>\{notes.openQuestions\}<\/p> <\/details>/,
  );
});

test("catalog and artwork preserve surname capitalization", () => {
  const names = catalog.all.flatMap((box) =>
    [...box.knownCards, ...box.model.cards, ...box.artwork.samples].map(
      (card) => card.player,
    ),
  );
  assert.ok(names.includes("Paul O'Neill"));
  for (const name of names) assert.doesNotMatch(name, /\bO['’][a-z]/);
  for (const file of readdirSync("data", { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith(".json")) continue;
    const data = readFileSync("data/" + file, "utf8");
    assert.doesNotMatch(data, /\bO['’][a-z]/, file);
    if (file === "artwork.json" || file === "hobby-checklist.json")
      assert.match(data, /Paul O'Neill/, file);
  }
});
