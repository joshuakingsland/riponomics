import assert from "node:assert/strict";
import test from "node:test";
import { sessionProfitDisplay } from "../src/Results";

for (const [missing, net, value, note] of [
  [1, 1294, "-$227.00", "excludes 1 unpriced card"],
  [3, 24994, "+$10.00", "excludes 3 unpriced cards"],
  [0, 23994, "$0.00", null],
] as const) {
  test(`session profit stays numeric with ${missing} unpriced cards`, () => {
    const display = sessionProfitDisplay(net, 23994, missing);
    assert.notEqual(display.value, "Unknown");
    assert.deepEqual(display, { value, note });
  });
}
