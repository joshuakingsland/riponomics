import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  artworkSamples,
  artworkSrc,
  createArtworkLookup,
  resolveArtwork,
  variantKind,
} from "../src/artworkLookup";
import { hobby, product, unresolved, type Card } from "../src/model";

const sample = (id: string, player: string) => ({
  id,
  player,
  ext: "webp",
  landscape: false,
});
const card = (patch: Partial<Card>): Card => ({
  id: "T1-Gold-7",
  number: "7",
  player: "José Example",
  team: "Testers",
  subset: "Parallel",
  parallel: "Gold",
  serial: null,
  ...patch,
});
const lookup = createArtworkLookup([
  sample("T1-Base-7", "José Example"),
  sample("T1-Base-8", "Other Person"),
  sample("T1-Insert-X-1", "Insert Only"),
]);

test("every catalog sample resolves to its own served image", () => {
  const samples = artworkSamples.filter((s) => s.id !== "box");
  assert(samples.length);
  for (const s of samples) {
    const match = hobby.cards.find((c) => c.id === s.id)!;
    const art = resolveArtwork(match);
    assert.equal(art.kind, "exact");
    assert(art.kind === "exact" && art.src === artworkSrc(s));
    assert(existsSync("public" + artworkSrc(s)), s.id);
  }
});
test("variants without their own image borrow the matching base card", () => {
  const gold = lookup(card({}));
  assert(gold.kind === "simulated");
  assert.equal(gold.src, "/card-art/T1-Base-7.webp");
  assert.equal(gold.label, "Gold");
  assert.equal(gold.variant, "parallel");
  assert.equal(gold.baseNumber, "7");
  assert.match(gold.alt, /^Simulated .*base card #7 artwork$/);

  // Different numbering falls back to the name, ignoring accents.
  const insert = lookup(
    card({ id: "T1-I-X9", number: "X9", player: "Jose Example" }),
  );
  assert(insert.kind === "simulated" && insert.baseNumber === "7");

  // A shared number with a different subject must not match by number.
  const clash = lookup(card({ number: "8" }));
  assert(clash.kind === "simulated" && clash.baseNumber === "7");
});
test("real hobby variants of sampled players carry the right variant kind", () => {
  for (const [parallel, kind] of [
    ["Gold", "parallel"],
    ["1991 Topps", "insert"],
    ["1991 Autograph", "autograph"],
    ["MLM Autograph Relic", "autograph"],
    ["Major League Material", "relic"],
    ["City Connect Relic", "relic"],
  ] as const)
    assert.equal(variantKind(parallel), kind, parallel);
  const judge = resolveArtwork(
    hobby.cards.find((c) => c.id === "S126-Gold-1")!,
  );
  assert(judge.kind === "simulated" && judge.src.endsWith("S126-Base-1.webp"));
});
test("the original renderer is used when no image applies", () => {
  const svg = { kind: "svg" };
  assert.deepEqual(lookup(card({ player: "Nobody", number: "99" })), svg);
  assert.deepEqual(lookup(card({ player: "Nobody" })), svg);
  // Base cards never borrow another card's picture.
  assert.deepEqual(
    lookup(card({ id: "T1-Base-9", number: "9", parallel: "Base" })),
    svg,
  );
  // Insert pictures are not base samples, and sets stay separate.
  assert.deepEqual(lookup(card({ player: "Insert Only", number: "1" })), svg);
  assert.deepEqual(lookup(card({ id: "T2-Gold-7" })), svg);
  const unknown = hobby.cards.find((c) => c.parallel === unresolved)!;
  assert.deepEqual(resolveArtwork(unknown), svg);
  for (const c of product.cards) assert.deepEqual(resolveArtwork(c), svg);
});
