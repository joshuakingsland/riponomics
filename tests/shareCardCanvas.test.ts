import assert from "node:assert/strict";
import test from "node:test";
import { catalog } from "../src/boxes";
import { sortOpeningCards } from "../src/sessionCards";
import { defaultCosts } from "../src/pricing";
import { purchase } from "../src/session";
import {
  SHARE_HEIGHT,
  SHARE_WIDTH,
  shareCardText,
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
    gross: "$150.00",
    netProceeds: "$125.00",
    excludedNote: "excludes 1 unpriced card",
    profitLoss: "+$25.00",
    roi: "25.00%",
    profit: 2500,
  });
  opening.result.net = 8000;
  assert.equal(shareStats(opening).profitLoss, "-$20.00");
  Object.assign(opening.result, { missing: 2, gross: 0, net: 0 });
  assert.deepEqual(shareStats(opening), {
    spent: "$100.00",
    gross: "$0.00",
    netProceeds: "$0.00",
    profitLoss: "-$100.00",
    roi: "-100.00%",
    profit: -10000,
    excludedNote: "excludes 2 unpriced cards",
  });
});

test("share PNG uses warm stock and vintage scoring inks", () => {
  assert.deepEqual([SHARE_WIDTH, SHARE_HEIGHT], [1080, 1350]);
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

test("receipt identifies the simulation, best pull and ledger", () => {
  const opening = purchase("box", defaultCosts, {}, 42);
  const box = catalog.bySku(opening.sku);
  const pulls = sortOpeningCards(opening, box);
  const text = shareCardText({ box, opening, pulls });
  assert.equal(text.badge, "SIMULATED");
  assert.equal(text.title, box.setName);
  assert.equal(text.player, pulls[0].card.player);
  assert.equal(text.site, "riponomics.vercel.app");
  assert.equal(text.footer, "Simulated opening · No real cards or purchases");
  assert.deepEqual(
    text.rows.map(([label]) => label),
    ["Spent", "Gross value", "Net proceeds", "Profit / loss", "ROI"],
  );
});
