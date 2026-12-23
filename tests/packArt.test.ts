import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { boxPhotoSrc, ripArtFor } from "../src/Artwork";
import { catalog, demoBox } from "../src/boxes";

const sealedBoxes = new Set([
  "2026-topps-chrome-football-hobby",
  "2026-bowman-football-hobby",
  "2026-27-upper-deck-series-1-hockey-hobby",
  "2025-26-panini-prizm-basketball-hobby",
  "2026-topps-stadium-club-football-hobby",
  "2025-topps-dynasty-baseball-hobby",
  "2025-panini-national-treasures-football-hobby",
]);

test("every real box has a WebP rip photo of the expected product", () => {
  const counts = { pack: 0, box: 0 };
  for (const box of catalog.boxes) {
    const art = ripArtFor(box);
    assert.equal(art.kind, "photo", box.id);
    assert.equal(art.photo, sealedBoxes.has(box.id) ? "box" : "pack", box.id);
    counts[art.photo]++;
    assert.equal(art.src, `/pack-art/${box.id}.webp`);
    const bytes = readFileSync(`public${art.src}`);
    assert.ok(bytes.length > 10_000, art.src);
    assert.equal(bytes.toString("latin1", 0, 4), "RIFF", art.src);
    assert.equal(bytes.toString("latin1", 8, 12), "WEBP", art.src);
  }
  assert.deepEqual(counts, { pack: 13, box: 7 });
});

test("the demo uses illustrated rip art", () => {
  assert.deepEqual(ripArtFor(demoBox), { kind: "illustrated" });
});

test("an unmapped product uses its box photo when available", () => {
  const box = { ...catalog.defaultBox, id: "future-product" };
  const src = boxPhotoSrc(box);
  assert.ok(src);
  assert.deepEqual(ripArtFor(box), { kind: "photo", src, photo: "box" });
  assert.deepEqual(
    ripArtFor({ ...box, artwork: { ...box.artwork, samples: [] } }),
    { kind: "illustrated" },
  );
});
