import { useState } from "react";
import {
  type Prices,
  type Costs,
  csvHeader,
  importPrices,
  settings,
  flags,
  cents,
} from "./pricing";
import { Money } from "./Common";
import { snapshot } from "./Results";
import type { Box } from "./boxes";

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
const csvUrl = (rows: string[]) =>
  "data:text/csv;charset=utf-8," +
  encodeURIComponent([csvHeader, ...rows].join("\n"));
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
        enabled. Changes here also update the proceeds of this session’s rips.
        Tax and inbound shipping apply from your next purchase.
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
  box,
  prices,
  save,
  initial,
}: {
  box: Box;
  prices: Prices;
  save: (p: Prices) => void;
  initial: Prices;
}) {
  const [error, message] = useState("");
  const real = !box.demo,
    cards = box.knownCards,
    // The model's only cards outside knownCards are its unmodeled hits.
    hasUnmodeled = box.model.cards.length > cards.length;
  const quotes = Object.values(prices);
  // Boxes without a template file offer a few generated placeholder rows.
  const template =
    box.priceTemplateUrl ??
    csvUrl(
      cards
        .slice(0, 10)
        .map(
          (c) =>
            c.id +
            ",raw,USD," +
            box.reviewed +
            ",TEMPLATE,0,Placeholder only - replace before use,0.00",
        ),
    );
  return (
    <>
      <h3>
        {quotes.length.toLocaleString("en-US")}/
        {cards.length.toLocaleString("en-US")} modeled variants priced
      </h3>
      {hasUnmodeled && (
        <p>
          This box can also produce unmodeled hits. They aren’t in the modeled
          checklist, have no price and count as $0.00.
        </p>
      )}
      <p>{snapshot(prices)}</p>
      <p>
        {quotes.filter((q) => flags(q).includes("Stale")).length} stale (over 90
        days) · {quotes.filter((q) => flags(q).includes("Thin")).length} thin
        (under 3 sales).{" "}
        {real
          ? "Default prices are dated SportsCardsPro raw comps, plus modeled estimates where no direct comp exists."
          : "Default prices are invented, with zero sales."}
      </p>
      {real && (
        <div className="template">
          <a
            className="outline"
            href={template}
            download={
              box.priceTemplateUrl?.split("/").at(-1) ??
              box.id + "-prices-template.csv"
            }
          >
            Download {box.brand} price template
          </a>
          <p>
            A short placeholder file, not market data. Replace every $0.00
            price, date, source and sales count with real market prices before
            you import it. Delete rows you can’t price, or they import as $0.00.
          </p>
        </div>
      )}
      <p>
        Import only data you have permission to use. Use raw USD prices for
        exact variant IDs
        {real ? ". To price other cards, use the " : " in the "}
        <a
          href={
            real
              ? csvUrl(cards.map((c) => c.id + ",raw,USD,,,,,"))
              : box.priceTemplateUrl
          }
          download={real ? box.id + "-card-ids.csv" : "prices.csv"}
        >
          {real ? "full card ID list" : "CSV template"}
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
