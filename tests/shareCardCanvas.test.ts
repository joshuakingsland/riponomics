import assert from "node:assert/strict";
import test from "node:test";
import { defaultCosts } from "../src/pricing";
import { purchase } from "../src/session";
import {
  SHARE_HEIGHT,
  SHARE_WIDTH,
  sharePalette,
  shareStats,
} from "../src/shareCardCanvas";

test("share receipt displays gross pulls and computes profit after costs", () => {
  const opening = purchase("box", defaultCosts, {}, 42);
  Object.assign(opening.result, {
    count: 2,
    missing: 1,
    spend: 10000,
    gross: 15000,
    net: 12500,
  });
  assert.deepEqual(shareStats(opening), {
    spent: "$100.00",
    pulled: "$150.00",
    net: "+$25.00",
    roi: "25.00%",
    profit: 2500,
  });
  opening.result.net = 8000;
  assert.equal(shareStats(opening).net, "-$20.00");
  opening.result.missing = 2;
  assert.deepEqual(shareStats(opening), {
    spent: "$100.00",
    pulled: "—",
    net: "—",
    roi: "—",
    profit: 0,
  });
});

test("share PNG uses warm stock and vintage scoring inks", () => {
  assert.deepEqual([SHARE_WIDTH, SHARE_HEIGHT], [1200, 675]);
  assert.deepEqual(sharePalette, {
    bg: "#F3ECDD",
    card: "#FBF8F0",
    kraft: "#E8DEC8",
    ink: "#191612",
    muted: "#5C5449",
    gain: "#1C6B43",
    loss: "#C93326",
    gold: "#B97D10",
    navy: "#1E3A5F",
  });
});
