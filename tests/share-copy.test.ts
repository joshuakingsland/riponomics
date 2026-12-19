import assert from "node:assert/strict";
import test from "node:test";
import { catalog } from "../src/boxes";
import { product } from "../src/model";
import { defaultCosts } from "../src/pricing";
import { resultText } from "../src/Results";
import { purchase } from "../src/session";
import { shareStats } from "../src/shareCardCanvas";
import { postText } from "../src/ShareRipModal";

for (const model of [
  product,
  catalog.get("2025-topps-dynasty-baseball-hobby").model,
]) {
  test(`share copy uses Rip ledger labels for ${model.sku}`, () => {
    const opening = purchase("box", defaultCosts, {}, 42, model);
    const box = catalog.bySku(opening.sku);
    for (const [missing, net, profit, note, roi] of [
      [0, 12500, "+$25.00", "", "25.00%"],
      [1, 8000, "-$20.00", " (excludes 1 unpriced card)", "-20.00%"],
      [2, 0, "-$100.00", " (excludes 2 unpriced cards)", "-100.00%"],
    ] as const) {
      Object.assign(opening.result, {
        count: 2,
        spend: 10000,
        gross: net ? 15000 : 0,
        net,
        missing,
      });
      const stats = shareStats(opening);
      const post = postText(box, opening, undefined);
      const summary = resultText(opening);
      for (const copy of [post, summary]) {
        for (const label of [
          "Spent",
          "Gross value",
          "Net proceeds",
          "Profit / loss",
          "ROI",
        ]) {
          assert.ok(copy.includes(label), copy);
        }
        assert.doesNotMatch(copy, /\bPulled \$|\bNet \$|• net |Unknown/);
      }
      assert.ok(
        post.endsWith(
          `Spent ${stats.spent}\nGross value ${stats.gross}\nNet proceeds ${stats.netProceeds}\nProfit / loss ${profit} (ROI ${roi})`,
        ),
      );
      assert.ok(
        summary.includes(
          `Spent $100.00 • Gross value ${stats.gross} • Net proceeds ${stats.netProceeds} • Profit / loss ${profit}${note} • ROI ${roi}`,
        ),
      );
    }
  });
}
