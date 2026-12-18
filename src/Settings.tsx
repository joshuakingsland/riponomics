import { useState } from "react";
import {
  type Prices,
  type Costs,
  importPrices,
  settings,
  flags,
  cents,
} from "./pricing";
import { Money } from "./Common";
import { snapshot } from "./Results";
import { hobby, knownCards, type Model } from "./model";

const fields = {
  tax: "Purchase tax",
  inbound: "Inbound shipping",
  fee: "Selling fee (%)",
  outbound: "Outbound shipping",
  supplies: "Supplies",
  minimum: "Minimum sale price",
  bulk: "Bulk net per card",
};
type Key = keyof typeof fields;
export function Fees({
  costs,
  save,
}: {
  costs: Costs;
  save: (c: Costs) => void;
}) {
  const [values, set] = useState(
    Object.fromEntries(
      Object.keys(fields).map((k) => [
        k,
        ((costs[k as Key] ?? 0) / 100).toFixed(2),
      ]),
    ),
  );
  const [bulk, toggle] = useState(costs.bulk !== null);
  const [error, message] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        try {
          const parsed = Object.fromEntries(
            Object.entries(values).map(([k, v]) => [
              k,
              k === "bulk" && !bulk ? null : cents(v),
            ]),
          );
          save(settings.parse({ ...costs, ...parsed }));
        } catch {
          message(
            "Use positive amounts or zero with up to two decimal places. Fees cannot exceed 100%.",
          );
        }
      }}
    >
      <h3>Once per purchase · USD</h3>
      <div className="pair">{(["tax", "inbound"] as Key[]).map(input)}</div>
      <h3>Per individually sold card</h3>
      <div className="pair">
        {(["fee", "outbound", "supplies", "minimum"] as Key[]).map(input)}
      </div>
      <p>
        Each card at or above the minimum sells separately. Fees round to the
        nearest cent. Lower-value cards are kept for $0 unless bulk sales are
        enabled.
      </p>
      <label className="check">
        <input
          type="checkbox"
          checked={bulk}
          onChange={(e) => toggle(e.target.checked)}
        />
        Sell lower-value cards in bulk
      </label>
      {bulk && input("bulk")}
      {error && <p role="alert">{error}</p>}
      <button className="primary">Save costs</button>
    </form>
  );
  function input(k: Key) {
    return (
      <Money
        key={k}
        label={fields[k]}
        value={values[k]}
        percent={k === "fee"}
        change={(v) => set({ ...values, [k]: v })}
      />
    );
  }
}
export function PricesPanel({
  model,
  prices,
  save,
  initial,
}: {
  model: Model;
  prices: Prices;
  save: (p: Prices) => void;
  initial: Prices;
}) {
  const [error, message] = useState("");
  const real = model === hobby,
    cards = real ? knownCards : model.cards;
  const quotes = Object.values(prices);
  return (
    <>
      <h3>
        {quotes.length}/{cards.length} variants priced
      </h3>
      <p>{snapshot(prices)}</p>
      <p>
        {quotes.filter((q) => flags(q).includes("Stale")).length} stale (over 90
        days) · {quotes.filter((q) => flags(q).includes("Thin")).length} thin
        (under 3 sales).{" "}
        {real
          ? "No resale prices are supplied. Full-product return projections are disabled."
          : "Default prices are invented, with zero sales."}
      </p>
      <p>
        Import only data you have permission to use. Use raw USD prices for
        exact variant IDs in the{" "}
        <a
          href={
            real
              ? "data:text/csv;charset=utf-8," +
                encodeURIComponent(
                  "id,condition,currency,date,source,samples,provenance,price\n" +
                    cards.map((c) => c.id + ",raw,USD,,,,,").join("\n"),
                )
              : "/prices.csv"
          }
          download="prices.csv"
        >
          CSV template
        </a>
        . Remove rows to mark unknown prices. Graded cards are excluded.
      </p>
      <p>
        A valid file replaces the active snapshot for future runs only. Data
        stays in this browser.
      </p>
      <label className="upload">
        Import CSV
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              if (f.size > 3000000) throw Error("Use a CSV under 3 MB.");
              save(importPrices(await f.text(), cards));
            } catch (err) {
              message((err as Error).message);
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="outline" onClick={() => save(initial)}>
        {real ? "Clear imported prices" : "Restore demo prices"}
      </button>
    </>
  );
}
