import { useState } from "react";
import { PlayerCard } from "./Artwork";
import { Modal } from "./Common";
import { Activity, RotateCcw, Share2, Star } from "lucide-react";
import { type Session, totals, type Opening } from "./session";
import { usd, pct } from "./Common";
import { roi, flags } from "./pricing";
import {
  demo,
  product,
  hobby,
  disclaimer,
  catalog,
  rateIndex,
  unresolved,
  type Card,
  type Model,
} from "./model";
export function describe(
  unit: string,
  costs: Opening["costs"],
  priceLabel: string,
  model = product,
) {
  const c = costs;
  return [
    "Riponomics • " + (model === hobby ? disclaimer : demo),
    model.name +
      " • " +
      model.format +
      " • " +
      unit +
      " • " +
      model.sku +
      " v" +
      model.version,
    "Purchase " +
      usd(c.price) +
      ", tax " +
      usd(c.tax) +
      ", inbound " +
      usd(c.inbound) +
      ". Fee " +
      pct(c.fee / 10000) +
      ", shipping " +
      usd(c.outbound) +
      ", supplies " +
      usd(c.supplies) +
      " per sold card. Below " +
      usd(c.minimum) +
      ": " +
      (c.bulk === null ? "keep" : "bulk net " + usd(c.bulk)) +
      " per card.",
    "Prices: " +
      priceLabel +
      ". Simulated only. No purchases, prizes or payouts.",
  ].join("\n");
}
export function snapshot(prices: Opening["prices"]) {
  if (!Object.keys(prices).length) return "No price data";
  const dates = Object.values(prices)
    .map((p) => p.date)
    .sort();
  let hash = 2166136261;
  for (const c of JSON.stringify(prices))
    hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return (
    dates[0] +
    (dates.at(-1) !== dates[0] ? " – " + dates.at(-1) : "") +
    " • " +
    Object.keys(prices).length +
    " raw USD • " +
    (hash >>> 0).toString(16)
  );
}
export function resultText(o: Opening) {
  const r = o.result,
    model = catalog(o.sku);
  if (model === hobby) {
    const pulls = o.packs
      .flat()
      .filter((c) => c.parallel !== "Base")
      .map((c) =>
        c.parallel === unresolved
          ? unresolved
          : "#" + c.number + " " + c.player + " · " + c.parallel,
      );
    return (
      describe(o.unit, o.costs, snapshot(o.prices), model) +
      "\nSeed " +
      o.seed +
      " • " +
      r.count +
      " cards • cost " +
      usd(r.spend) +
      " • " +
      r.missing +
      " unpriced.\n" +
      (pulls.join(" | ") || "All base cards")
    );
  }
  return (
    describe(o.unit, o.costs, snapshot(o.prices)) +
    "\nSeed " +
    o.seed +
    " • " +
    r.count +
    " cards • cost " +
    usd(r.spend) +
    " • gross " +
    usd(r.gross) +
    " • net " +
    usd(r.net) +
    (r.missing
      ? " partial only, " + r.missing + " unpriced"
      : " • P/L " + usd(r.profit!)) +
    (r.best
      ? " • best priced " +
        r.best.player +
        " " +
        r.best.parallel +
        " " +
        usd(r.highest)
      : "")
  );
}
export function Score({
  model,
  history,
  reset,
}: {
  model: Model;
  history: Session["history"];
  reset: () => void;
}) {
  const r = totals(history),
    gain = r.net - r.spend;
  const real = model === hobby;
  const groups: Record<string, number> = { Insert: 0, Parallel: 0, Hit: 0 };
  if (real)
    for (const o of history)
      for (const c of o.packs.flat()) {
        const group = rateIndex.get(c.parallel)?.group;
        if (group) groups[group]++;
        else if (c.parallel === unresolved) groups.Hit++;
      }
  const metrics = real
    ? [
        ["Spent", usd(r.spend)],
        ["Cards", r.count],
        ["Inserts", groups.Insert],
        ["Parallels", groups.Parallel],
        ["Auto / relic", groups.Hit],
        ["Unpriced", r.missing],
      ]
    : [
        ["Spent", usd(r.spend)],
        ["Gross value", usd(r.gross)],
        ["Net proceeds", usd(r.net)],
        [
          "Profit / loss",
          r.missing ? "Unknown" : (gain > 0 ? "+" : "") + usd(gain),
        ],
        ["Biggest hit", r.best ? usd(r.highest) : "—"],
        ["Unpriced", r.missing],
      ];
  return (
    <section className="score" aria-label="Your session">
      <div className="line">
        <h2>
          <Activity />
          Your session
        </h2>
        <button disabled={!history.length} onClick={reset}>
          <RotateCcw />
          Reset
        </button>
      </div>
      <div className="numbers">
        {metrics.map(([key, value]) => (
          <div key={key}>
            <small>{key}</small>
            <strong
              className={
                key === "Profit / loss" && gain && !r.missing
                  ? gain < 0
                    ? "loss"
                    : "gain"
                  : ""
              }
            >
              {value}
            </strong>
          </div>
        ))}
      </div>
      {!!r.count && (
        <p>
          {r.count - r.missing} of {r.count} priced{" "}
          {real
            ? r.count === r.missing
              ? "· No resale estimates"
              : "· Known gross " + usd(r.gross) + " · Partial net " + usd(r.net)
            : r.missing
              ? "· Partial gross and net only. Unpriced cards are kept."
              : ""}{" "}
          {r.best &&
            " · Best priced card: " + r.best.player + " " + r.best.parallel}
        </p>
      )}
    </section>
  );
}
export function OpeningResult({
  opening: o,
  share,
  expanded = false,
}: {
  expanded?: boolean;
  opening: Opening;
  share: () => void;
}) {
  const [view, inspect] = useState<Card | null>(null);
  const model = catalog(o.sku),
    real = model === hobby,
    noPrices = real && o.result.count === o.result.missing;
  const r = o.result,
    ratio = roi(r.net - r.spend, r.spend);
  return (
    <section className="panel latest">
      <div className="line">
        <h2>Latest opening</h2>
        <button className="link" onClick={share}>
          <Share2 />
          Share
        </button>
      </div>
      <p>
        {o.unit === "box" ? "Full box" : "Single pack"} · {r.count - r.missing}/
        {r.count} priced · {r.missing + " unpriced"} · Seed {o.seed} · v
        {o.version}
      </p>
      <div className="metrics">
        {[
          ["Total cost", usd(r.spend)],
          ["Gross value", noPrices ? "—" : usd(r.gross)],
          ["Net proceeds", noPrices ? "—" : usd(r.net)],
          [
            "Profit / loss",
            real || r.profit === null ? "Unknown" : usd(r.profit),
          ],
          ["ROI", real || r.missing || ratio === null ? "—" : pct(ratio)],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      {real && (
        <>
          <p>
            {noPrices
              ? "No resale values supplied."
              : "Only imported prices contribute to gross and net."}{" "}
            Full profit projections are unavailable.
          </p>
          <div className="highlights">
            {o.packs
              .flat()
              .filter((c) => c.parallel !== "Base")
              .map((c, i) => (
                <button type="button" key={i} onClick={() => inspect(c)}>
                  <small>
                    {c.parallel === unresolved ? "Unresolved hit" : c.parallel}
                  </small>
                  <b>{c.player}</b>
                  <span>
                    {c.team} · #{c.number}
                  </span>
                </button>
              ))}
          </div>
        </>
      )}
      {!real && !!r.missing && (
        <p>
          Partial gross and net only. Unpriced cards are kept for this lower
          bound. Profit unavailable.
        </p>
      )}
      {r.best && (
        <p>
          <Star /> Biggest priced hit · {r.best.player} · {r.best.parallel} ·{" "}
          {usd(r.highest)}
        </p>
      )}
      {view && (
        <Modal
          title="Card details"
          fictional={false}
          close={() => inspect(null)}
        >
          <div className="stage previewCard">
            <PlayerCard card={view} />
          </div>
          <h3>
            #{view.number} · {view.player}
          </h3>
          <p>
            {view.team} · {view.parallel}
          </p>
          {rateIndex.has(view.parallel) && (
            <p>
              Hobby rate for this entire group · 1:
              {rateIndex
                .get(view.parallel)!
                .denominator.toLocaleString("en-US")}{" "}
              packs. Individual cards are sampled uniformly in this estimate.
            </p>
          )}
        </Modal>
      )}
      <details open={expanded}>
        <summary>View all {r.count} cards and price sources</summary>
        {o.packs.map((pack, i) => (
          <div key={i}>
            <h3>
              {o.sources[i].label}
              {o.sources[i].bonusPackId && (
                <span className="bonusTag">Bonus pack</span>
              )}
            </h3>
            {pack.map((c, j) => {
              const price = o.prices[c.id];
              return (
                <div className="item" key={j}>
                  <div>
                    {real ? (
                      <button className="inspect" onClick={() => inspect(c)}>
                        #{c.number} {c.player} · {c.parallel}
                      </button>
                    ) : (
                      <b>
                        #{c.number} {c.player} · {c.parallel}
                      </b>
                    )}
                    <p>
                      {real && c.team + " · "}
                      {price
                        ? [
                            price.source,
                            price.date,
                            price.provenance,
                            price.samples + " sales",
                            ...flags(price),
                          ].join(" · ")
                        : "Unpriced"}
                    </p>
                  </div>
                  <b>{price ? usd(price.cents) : "—"}</b>
                </div>
              );
            })}
          </div>
        ))}
      </details>
    </section>
  );
}
