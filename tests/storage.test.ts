import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { catalog, defaultBoxPrices, demoBox } from "../src/boxes";
import { type Prices, defaultCosts, flagNotes, importPrices } from "../src/pricing";
import { packPrices, unpackPrices } from "../src/priceDiff";
import {
  MAX_HISTORY,
  add,
  empty,
  purchase,
  reveal,
  totals,
  type Session,
} from "../src/session";
import {
  compactStorage,
  decodeStore,
  encodeStore,
  freshStore,
  storeKey,
} from "../src/storage";
import { packLayout } from "../src/stats";

const treasures = catalog.get("2025-panini-national-treasures-football-hobby");
const dynasty = catalog.get("2025-topps-dynasty-baseball-hobby");
const defaults = defaultBoxPrices(treasures);
const ids = Object.keys(defaults);
const custom = (cents: number) => ({
  cents,
  date: "2026-12-01",
  source: "My sales",
  samples: 4,
  provenance: "Receipt",
});
const rip = (s: Session, prices: Prices, seed: number, box = treasures) => {
  const o = purchase("box", defaultCosts, prices, seed, box.model);
  return reveal(add(s, o), o.result.count);
};
/** The format written before version 2. */
const legacy = (session: Session, prices: Prices, box = treasures) => {
  const snapshots = [...new Set(session.history.map((o) => o.prices))];
  return JSON.stringify({
    ...freshStore(prices, box),
    session: {
      version: box.model.version,
      sku: box.model.sku,
      shown: session.shown,
      snapshots,
      history: session.history.map(({ seed, unit, at, costs, prices: p }) => ({
        seed,
        unit,
        at,
        costs,
        snapshot: snapshots.indexOf(p),
      })),
    },
  });
};
function memoryStorage(entries: Record<string, string>) {
  const map = new Map(Object.entries(entries));
  return {
    map,
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
}

test("price maps survive as small differences from the defaults", () => {
  assert.deepEqual(packPrices({ ...defaults }, defaults), { base: "default" });
  assert.equal(unpackPrices({ base: "default" }, defaults), defaults);
  const edited: Prices = { ...defaults, [ids[0]]: custom(12345) };
  delete edited[ids[1]];
  for (const prices of [edited, { [ids[5]]: custom(1) }, {}]) {
    const text = JSON.stringify(packPrices(prices, defaults));
    assert(text.length < 300, text.length + " characters");
    assert.deepEqual(unpackPrices(JSON.parse(text), defaults), prices);
  }
});
test("edits between rips replay exactly from a small save", () => {
  const edited: Prices = { ...defaults, [ids[0]]: custom(12345) };
  const imported: Prices = Object.fromEntries(
    ids.slice(0, 20).map((id, i) => [id, custom(i * 100)]),
  );
  let session = empty;
  [defaults, edited, defaults, imported].forEach((prices, i) => {
    session = rip(session, prices, 50 + i);
  });
  const db = { ...freshStore(imported, treasures), session };
  const text = encodeStore(db, treasures, defaults);
  assert(text.length < 3000, text.length + " characters");
  assert.deepEqual(decodeStore(text, treasures, defaults), db);
});
test("a full history stays under 7 KB per box and keeps its totals", () => {
  let size = 0;
  for (const box of catalog.boxes) {
    const prices = defaultBoxPrices(box);
    let session = empty;
    for (let i = 0; i < MAX_HISTORY + 5; i++)
      session = rip(session, prices, 0xffffffff - i, box);
    assert.equal(session.history.length, MAX_HISTORY);
    const text = encodeStore({ ...freshStore(prices, box), session }, box, prices);
    size += text.length;
    assert(text.length < 7_000, `${box.id}: ${text.length} characters`);
    const back = decodeStore(text, box, prices).session;
    assert.deepEqual(totals(back.history), totals(session.history));
  }
  console.log("All boxes with a full history:", size, "characters");
  // All boxes share one quota of about 5 MB.
  assert(size < 250_000, size + " characters");
});
test("old saves load, follow current defaults and keep imported prices", () => {
  // Earlier defaults: same source, one price since changed.
  const earlier: Prices = {
    ...defaults,
    [ids[0]]: { ...defaults[ids[0]], cents: 1 },
  };
  const imported: Prices = { [ids[2]]: custom(700) };
  const session = rip(rip(empty, earlier, 1), imported, 2);
  const db = decodeStore(legacy(session, imported), treasures, defaults);
  assert.deepEqual(db.prices, imported);
  assert.deepEqual(db.session, {
    ...rip(rip(empty, defaults, 1), imported, 2),
    history: db.session.history,
  });
  assert.deepEqual(db.session.history[0], session.history[0]);
  assert.equal(db.session.history[1].prices, defaults);
  assert.deepEqual(
    db.session.history[1].packs,
    session.history[1].packs,
  );
  const plain = decodeStore(legacy(empty, earlier), treasures, defaults);
  assert.equal(plain.prices, defaults);
});
test("an edited price template in an old save is never taken for defaults", () => {
  for (const box of catalog.boxes) {
    const prices = defaultBoxPrices(box);
    const csv = readFileSync("public" + box.priceTemplateUrl, "utf8");
    const template = importPrices(csv, box.knownCards, "2099-01-01");
    const [id] = Object.keys(template);
    template[id] = { ...template[id], cents: 98765 };
    const db = decodeStore(legacy(empty, template, box), box, prices);
    assert.deepEqual(db.prices, template, box.id);
  }
});
test("damaged saves reset only what is broken", () => {
  const fresh = freshStore(defaults, treasures);
  for (const text of ["", "{", "null", "[]", "{}", '{"v":2}', '{"v":2,"prices":0}'])
    assert.deepEqual(decodeStore(text, treasures, defaults), fresh, text);
  const imported: Prices = { [ids[2]]: custom(700) };
  const session = rip(empty, imported, 3);
  const data = JSON.parse(
    encodeStore({ ...fresh, prices: imported, session }, treasures, defaults),
  );
  data.session.version = "replaced";
  const db = decodeStore(JSON.stringify(data), treasures, defaults);
  assert.deepEqual(db.prices, imported);
  assert.deepEqual(db.session, empty);
});
test("oversized saves of every box shrink and orphaned ones are removed", () => {
  const prices = defaultBoxPrices(dynasty);
  const session = rip(empty, defaults, 8);
  const current = encodeStore(freshStore(prices, dynasty), dynasty, prices);
  const storage = memoryStorage({
    "riponomics/selected-box": dynasty.id,
    other: '{"prices":{"not":"ours"}}',
    [storeKey(treasures)]: legacy(session, defaults),
    [storeKey(dynasty)]: current,
    ["riponomics/" + treasures.model.sku + "/0.0.1"]: legacy(session, defaults),
  });
  compactStorage(storage, catalog.boxes, defaultBoxPrices);
  assert.deepEqual(
    new Set(storage.map.keys()),
    new Set([
      "riponomics/selected-box",
      "other",
      storeKey(treasures),
      storeKey(dynasty),
    ]),
  );
  assert.equal(storage.map.get(storeKey(dynasty)), current);
  const text = storage.map.get(storeKey(treasures))!;
  assert(text.length < 1000, text.length + " characters");
  assert.deepEqual(decodeStore(text, treasures, defaults).session, session);
});
test("pack layouts and price warnings read as plain English", () => {
  assert.equal(packLayout(treasures), "1 pack × 10 cards");
  assert.equal(packLayout(dynasty), "1 pack × 1 card");
  assert.equal(packLayout(demoBox), "6 packs × 8 cards");
  const now = Date.parse("2026-12-19");
  assert.deepEqual(flagNotes(custom(1), now), []);
  assert.deepEqual(
    flagNotes({ ...custom(1), samples: 1, date: "2026-01-01" }, now),
    ["Comp older than 90 days", "Limited comp data"],
  );
});
