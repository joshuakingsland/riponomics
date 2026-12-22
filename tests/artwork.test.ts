import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  artworkCoverage,
  artworkSamples,
  artworkSrc,
  createArtworkLookup,
  resolveArtwork,
  variantFinish,
  variantKind,
} from "../src/artworkLookup";
import { catalog } from "../src/boxes";
import {
  artworkFor,
} from "../src/artworkLookup";
import {
  hobby,
  knownCards,
  product,
  unresolved,
  type Card,
} from "../src/model";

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

/** Boxes that may have no card photos yet. Any other box must have some. */
const awaitingPhotos = new Set([
  "2026-topps-chrome-baseball-hobby",
  "2026-bowman-baseball-hobby",
  "2026-topps-heritage-baseball-hobby",
  "2025-topps-chrome-football-hobby",
  "2026-topps-stadium-club-football-hobby",
]);
/** Whether a box has photos of cards, not just of the sealed box. */
const hasCardPhotos = (box: (typeof catalog.boxes)[number]) =>
  box.artwork.samples.some((s) => s.id !== "box");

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
  assert.equal(gold.src, "/card-art/2026-topps-series-1-baseball-hobby/T1-Base-7.webp");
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
test("the typographic placeholder is used when no image applies", () => {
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
  assert.equal(resolveArtwork(unknown).kind, "exact");
  for (const c of product.cards) assert.deepEqual(resolveArtwork(c), svg);
});

test("simulated frames follow the variant name", () => {
  for (const [name, finish] of [
    ["Rainbow Foil", "rainbow"],
    ["Gold Rainbow Foil", "rainbow"],
    ["Purple Rainbow Holo", "rainbow"],
    ["Gold", "gold"],
    ["Gold /2026", "gold"],
    ["Royal Blue", "royal"],
    ["Foilboard", "foilboard"],
    ["Independence Day", "independence"],
    ["1991 Topps", "insert"],
    ["1991 Autograph", "autograph"],
    ["Independence Day Autograph", "autograph"],
    ["City Connect Relic", "relic"],
  ] as const)
    assert.equal(variantFinish(name), finish, name);
  const shown = (patch: Partial<Card>) => {
    const art = lookup(card(patch));
    assert(art.kind === "simulated");
    return [art.label, art.serial, art.variant];
  };
  assert.deepEqual(shown({}), ["Gold", 2026, "parallel"]);
  assert.deepEqual(shown({ parallel: "Gold /2026" }), [
    "Gold",
    2026,
    "parallel",
  ]);
  assert.deepEqual(shown({ parallel: "Independence Day", serial: 76 }), [
    "Independence Day",
    76,
    "parallel",
  ]);
  assert.deepEqual(shown({ parallel: "Rainbow Foil" }), [
    "Rainbow Foil",
    null,
    "parallel",
  ]);
});
test("artwork coverage grows with the catalog and skips unknown hits", () => {
  const base = (number: string, player: string) =>
    card({ id: "T1-Base-" + number, number, player, parallel: "Base" });
  const cards = [
    base("7", "José Example"),
    base("9", "Nobody"),
    card({}),
    card({ id: "T1-Gold-9", number: "9", player: "Nobody" }),
    card({ id: "T1-Insert-X-1", number: "X-1", player: "Insert Only" }),
    card({ id: "T1-unknown", parallel: unresolved }),
  ];
  assert.deepEqual(artworkCoverage(cards, lookup), {
    base: { total: 2, exact: 1, simulated: 0, svg: 1 },
    variants: { total: 3, exact: 1, simulated: 1, svg: 1 },
  });
  const more = createArtworkLookup([
    sample("T1-Base-7", "José Example"),
    sample("T1-Base-9", "Nobody"),
    sample("box", "Not a card"),
  ]);
  assert.deepEqual(artworkCoverage(cards, more), {
    base: { total: 2, exact: 2, simulated: 0, svg: 0 },
    variants: { total: 3, exact: 0, simulated: 2, svg: 1 },
  });
  assert.deepEqual(artworkCoverage([], lookup).base.total, 0);
});
test("live coverage is derived from the data files", () => {
  const ids = new Set(artworkSamples.map((s) => s.id));
  const { base, variants } = artworkCoverage(knownCards);
  const bases = knownCards.filter((c) => c.parallel === "Base");
  assert.equal(base.total, bases.length);
  assert.equal(base.exact, bases.filter((c) => ids.has(c.id)).length);
  assert.equal(
    base.exact + variants.exact,
    knownCards.filter((c) => ids.has(c.id)).length,
  );
  for (const g of [base, variants])
    assert.equal(g.exact + g.simulated + g.svg, g.total);
  assert.equal(base.total + variants.total, knownCards.length);
});

test("every resolved photo exists and placeholders never hide a listed photo", () => {
  assert.equal(catalog.boxes.length, 20);
  for (const box of catalog.boxes) {
    assert.equal(box.genericCards, false, box.id + " must not use genericCards");
    const resolve = artworkFor(box);
    const photos = new Set(box.artwork.samples.map((s) => s.id));
    const photographed = hasCardPhotos(box);
    assert(
      photographed || awaitingPhotos.has(box.id),
      box.id + " has no card photos",
    );
    for (const c of box.model.cards) {
      const a = resolve(c);
      // Without card photos, every card must use the typographic placeholder.
      if (!photographed) assert.equal(a.kind, "svg", box.id + " " + c.id);
      if (photos.has(c.id)) assert.equal(a.kind, "exact", box.id + " " + c.id);
      if (a.kind !== "svg")
        assert(existsSync("public" + a.src), box.id + " missing " + a.src);
    }
  }
});

test("dataset parallels borrow only their own player's base photo", () => {
  const set = "2025-panini-prizm-football-hobby";
  const other = "2026-topps-series-2-baseball-hobby";
  const made = (variant: string, number: string, player: string) =>
    card({
      id: `${set}-${variant.replaceAll(" ", "-")}-${number}`,
      number,
      player,
      parallel: variant,
    });
  const photographed = made("Base", "1", "Photo Player");
  const plain = made("Base", "2", "Plain Player");
  const basePrizm = made("Base Prizm", "2", "Plain Player");
  const resolve = createArtworkLookup(
    [
      sample(photographed.id, "Photo Player"),
      // A photographed parallel whose name starts with "Base" is not a base card.
      sample(basePrizm.id, "Plain Player"),
    ],
    { ...catalog.get(set), knownCards: [photographed, plain, basePrizm] },
  );
  const svg = { kind: "svg" };

  const foil = resolve(made("Rainbow Foil", "1", "Photo Player"));
  assert(foil.kind === "simulated");
  assert(foil.src.endsWith(`/${set}-Base-1.webp`));
  assert.equal(foil.baseNumber, "1");
  assert.equal(resolve(photographed).kind, "exact");
  assert.equal(resolve(basePrizm).kind, "exact");

  // No base photo means a placeholder, for the base card and its parallels.
  assert.deepEqual(resolve(plain), svg);
  assert.deepEqual(resolve(made("Rainbow Foil", "2", "Plain Player")), svg);
  // Base cards never borrow, even from another card of the same player.
  assert.deepEqual(resolve(made("Base", "3", "Photo Player")), svg);
  // Another product never borrows, even for the same player and number.
  assert.deepEqual(
    resolve({
      ...made("Rainbow Foil", "1", "Photo Player"),
      id: other + "-Rainbow-Foil-1",
    }),
    svg,
  );
});
test("live dataset variants borrow a listed base photo of the same player", () => {
  const plainName = (s: string) =>
    s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  for (const box of catalog.boxes) {
    const resolve = artworkFor(box);
    const bySrc = new Map(
      box.knownCards
        .filter((c) =>
          ["Base", "Chrome Prospects", "Chrome Base Cards"].includes(c.parallel),
        )
        .map((c) => [artworkSrc({ id: c.id, ext: "webp" }, box.artwork.path), c]),
    );
    for (const c of box.knownCards) {
      const art = resolve(c);
      if (art.kind !== "simulated") continue;
      assert.notEqual(c.parallel, "Base", c.id);
      const base = bySrc.get(art.src);
      assert(base, c.id + " borrowed " + art.src);
      if (base.parallel !== "Base") {
        assert.equal(c.subset, base.parallel);
        assert.match(c.parallel, base.parallel === "Chrome Prospects"
          ? /^Prospect /
          : /^Chrome Base Cards /);
        assert.equal(c.number, base.number);
      }
      assert.equal(plainName(base.player), plainName(c.player), c.id);
    }
    if (!hasCardPhotos(box) && awaitingPhotos.has(box.id)) continue;
    // An unlisted parallel of a photographed base card, as expansions add them.
    const photos = new Set(box.artwork.samples.map((s) => s.id));
    const base = box.knownCards.find(
      (c) => c.parallel === "Base" && photos.has(c.id),
    );
    assert(base, box.id + " has no base photo");
    const art = resolve({
      ...base,
      id: base.id.replace("-Base-", "-Test-Foil-"),
      parallel: "Test Foil",
    });
    assert(art.kind === "simulated", box.id);
    assert.equal(bySrc.get(art.src)?.id, base.id);
  }
});
test("dataset boxes have a short set label", () => {
  for (const [id, label] of [
    ["2026-topps-series-1-baseball-hobby", "S1 • 26"],
    ["2026-topps-series-2-baseball-hobby", "Series 2 • 26"],
    ["2025-panini-prizm-football-hobby", "Prizm • 25"],
    ["2026-27-topps-hoops-basketball-hobby", "Hoops • 26"],
    ["2026-27-upper-deck-series-1-hockey-hobby", "UD S1 • 26"],
  ])
    assert.equal(catalog.get(id).artwork.cardLabel, label);
});

test("Chrome Prospect photos require matching set, number and subject", () => {
  const box = catalog.get("2026-bowman-chrome-baseball-hobby");
  const base = box.knownCards.find(
    (c) => c.parallel === "Chrome Prospects" && c.subset === c.parallel,
  )!;
  const resolve = createArtworkLookup([sample(base.id, base.player)], box);
  const foil = {
    ...base,
    id: base.id.replace("-Chrome-Prospects-", "-Prospect-X-Fractor-"),
    parallel: "Prospect X-Fractor",
  };
  const art = resolve(foil);
  assert(art.kind === "simulated" && art.src.endsWith(base.id + ".webp"));
  assert.equal(resolve({ ...foil, number: "BCP-999" }).kind, "svg");
  assert.equal(resolve({ ...foil, player: "Other" }).kind, "svg");
  assert.equal(resolve({ ...foil, id: "other-" + foil.id }).kind, "svg");
  assert.equal(resolve({ ...foil, parallel: "Base" }).kind, "svg");
});
