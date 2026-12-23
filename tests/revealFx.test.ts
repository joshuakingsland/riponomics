import assert from "node:assert/strict";
import test from "node:test";
import { badgeThresholds } from "../src/badges";
import { catalog, type Card } from "../src/boxes";
import {
  BASE_CAP,
  BASE_STEP,
  SWEAT_MS,
  TILE_MS,
  isAutoOrRelic,
  readFastRip,
  revealEnd,
  revealFx,
  revealSchedule,
  revealSound,
  saveFastRip,
} from "../src/revealFx";

const box = catalog.boxes.find((b) => !b.demo)!;
const { hit, chase } = badgeThresholds(box);
const card = (over: Partial<Card>): Card =>
  ({ ...box.knownCards[0], serial: undefined, ...over }) as Card;
const base = card({ parallel: "Base", subset: "Base" });

test("plain base cards get no treatment at any price", () => {
  assert.deepEqual(revealFx({ card: base, cents: 25 }, box), {
    tier: "base",
    sweat: false,
    chase: false,
    badge: false,
  });
  // Plain base never earns a badge, so even a costly one stays base.
  assert.equal(revealFx({ card: base, cents: chase * 4 }, box).tier, "base");
});

test("print runs set the tier from the parallel name or checklist serial", () => {
  const tier = (parallel: string, serial?: number) =>
    revealFx({ card: card({ parallel, subset: "Base", serial }), cents: 0 }, box).tier;
  assert.equal(tier("Blue Refractor /150"), "chrome");
  assert.equal(tier("Gold Refractor /50"), "gold");
  assert.equal(tier("Orange Refractor /25"), "gold");
  assert.equal(tier("Red Refractor /5"), "red");
  assert.equal(tier("Black /10"), "red");
  assert.equal(tier("Superfractor /1"), "one");
  assert.equal(tier("Base", 1), "one");
  assert.equal(tier("Refractor"), "chrome");
});

test("numbered, autographed and badged cards get a suspense beat", () => {
  const fx = (c: Partial<Card>, cents = 0) => revealFx({ card: card(c), cents }, box);
  assert.equal(fx({ parallel: "Refractor", subset: "Base" }).sweat, false);
  assert.equal(fx({ parallel: "Refractor /250", subset: "Base" }).sweat, true);
  assert.equal(fx({ parallel: "Base", subset: "Rookie Autographs" }).sweat, true);
  assert.equal(fx({ parallel: "Base", subset: "Rookie Autographs" }).tier, "chrome");
  assert.equal(fx({ parallel: "Relic", subset: "Jersey Relics" }).sweat, true);
  const badged = fx({ parallel: "Refractor", subset: "Base" }, hit);
  assert.deepEqual(badged, { tier: "gold", sweat: true, chase: false, badge: true });
  const chased = fx({ parallel: "Refractor", subset: "Base" }, chase);
  assert.equal(chased.chase, true);
  assert.equal(chased.tier, "gold");
});

test("autos and relics are read from subset or parallel text", () => {
  assert.equal(isAutoOrRelic({ parallel: "Base", subset: "Dual Autographs" }), true);
  assert.equal(isAutoOrRelic({ parallel: "Patch /25", subset: "Base" }), true);
  assert.equal(isAutoOrRelic({ parallel: "Refractor", subset: "Base" }), false);
});

test("the reveal sound follows the biggest badge", () => {
  const none = { badge: false, chase: false };
  assert.equal(revealSound([none, none]), null);
  assert.equal(revealSound([none, { badge: true, chase: false }]), "hit");
  assert.equal(
    revealSound([{ badge: true, chase: false }, { badge: true, chase: true }]),
    "bigHit",
  );
});

test("base cards come first, hits after, least valuable hit first", () => {
  // Pages list the most valuable card first.
  const sweat = [true, true, false, false, false];
  const d = revealSchedule(sweat);
  assert.deepEqual(d.slice(2), [0, BASE_STEP, 2 * BASE_STEP]);
  assert.ok(d[1] > d[4], "hits wait for the base cards");
  assert.ok(d[0] > d[1], "the top card is revealed last");
  assert.equal(revealEnd(d, sweat), d[0] + SWEAT_MS);
});

test("schedules stay short on big pages", () => {
  const many = revealSchedule(Array.from({ length: 20 }, (_, i) => i < 15));
  assert.ok(Math.max(...many) <= BASE_CAP * BASE_STEP + 220 + 1400);
  const bases = revealSchedule(new Array(40).fill(false));
  assert.equal(Math.max(...bases), BASE_CAP * BASE_STEP);
  assert.equal(revealEnd(bases, new Array(40).fill(false)), BASE_CAP * BASE_STEP + TILE_MS);
  assert.deepEqual(revealSchedule([]), []);
});

test("fast rip preference defaults off and survives missing storage", () => {
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
  assert.equal(readFastRip(storage), false);
  saveFastRip(true, storage);
  assert.equal(data.get("riponomics-fast-rip"), "on");
  assert.equal(readFastRip(storage), true);
  saveFastRip(false, storage);
  assert.equal(readFastRip(storage), false);
  const broken = {
    getItem: () => {
      throw new Error("denied");
    },
    setItem: () => {
      throw new Error("denied");
    },
  };
  assert.equal(readFastRip(broken), false);
  assert.doesNotThrow(() => saveFastRip(true, broken));
  // No localStorage at all on the server.
  assert.equal(readFastRip(), false);
});
