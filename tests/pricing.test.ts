import test from "node:test";
import assert from "node:assert/strict";
import { priceSourceLabel } from "../src/pricing";

const label = (provenance: string, source = "SportsCardsPro") =>
  priceSourceLabel({
    provenance,
    source,
    cents: 150,
    date: "2026-12-01",
    samples: 1,
  });

test("modeled quotes include replacements and estimates citing direct comps", () => {
  for (const method of [
    "Tier estimate by player and rarity | SCP reference Hunter RPA silver /25 $264.50 guide",
    "SportsCardsPro Dec 2026 Base tier median (checklist completion)",
    "Gold tier average",
    "base SCP fallback $0.15 listing-floor adjusted",
    "Outlier replaced: exact SCP $100 used set median",
    "rookie estimate",
    "exact SCP $150.00 (Red proxy)",
    "extrapolated",
    "modeled",
  ])
    assert.equal(label(method), "Modeled estimate", method);
});

test("direct comps retain their source after floor and bulk adjustments", () => {
  for (const method of [
    "base exact SCP $1.25 listing-floor adjusted",
    "exact SCP $150.00",
    "SportsCardsPro Dec 2026 exact sold comp (Aaron Judge)",
    "SportsCardsPro ungraded guide",
    "exact SCP $2 bulk adjusted",
    "exact SCP $2 bulk liquidity adjusted",
  ])
    assert.equal(label(method), "SportsCardsPro", method);
});

test("custom sources take precedence over provenance", () => {
  assert.equal(label("tier median", "My prices"), "My prices");
});
