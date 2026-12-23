import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { catalog } from "../src/boxes";
import { FoilPack, Pack, hasPackTheme } from "../src/Artwork";

test("every catalog box and demo has pack art", () => {
  assert.equal(typeof Pack, "function");
  assert.equal(typeof FoilPack, "function");
  for (const box of catalog.all) assert.ok(hasPackTheme(box.id), box.id);
  assert.equal(hasPackTheme("constructor"), false);
});

test("foil packs have independent crimps and unique definitions", () => {
  const pack = () =>
    createElement(FoilPack, { box: catalog.defaultBox, uidSuffix: "test" });
  const html = renderToStaticMarkup(createElement("div", null, pack(), pack()));
  for (const name of ["packet foilPack", "foilPackTop", "foilPackBody"]) {
    assert.equal(html.split('class="' + name + '"').length, 3);
  }
  const ids = Array.from(html.matchAll(/ id="([^"]+)"/g), (match) => match[1]);
  assert.ok(ids.length > 0);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /-foil-test-/);
});
