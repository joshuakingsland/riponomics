import { useState } from "react";
import { PlayerCard } from "./Artwork";
import { Modal } from "./Common";
import { Activity, Gift, RotateCcw, Share2, Star } from "lucide-react";
import { type Session, totals, type Opening } from "./session";
import { usd, pct } from "./Common";
import { roi, flags } from "./pricing";
import {
  bonusStats,
  bonusText,
  bonusVariants,
  plural,
  type BonusStats,
} from "./stats";
import {
  bonusPerBox,
  cardTeam,
  cardTitle,
  catalog,
  unresolved,
  type Card,
} from "./boxes";
import { demo, product, type Model } from "./model";
export function describe(
  unit: string,
  costs: Opening["costs"],
  priceLabel: string,
  model = product,
) {
  const c = costs,
    box = catalog.bySku(model.sku);
  return [
    "Riponomics • " + (box.demo ? demo : box.notes.disclaimer),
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
export const BonusTag = () => (
  <span className="bonusTag">
    <Gift />
    Bonus pack
  </span>
);
/** Pack count and hits from bonus packs. `perBox` shows simulation averages. */
export function BonusBreakdown({
  stats,
  perBox = false,
}: {
  stats: BonusStats;
  perBox?: boolean;
}) {
  if (!stats.packs) return null;
  const count = (n: number) =>
    perBox ? (n / stats.openings).toFixed(2) : n.toLocaleString("en-US");
  const metrics = [
    ["Packs", count(stats.packs)],
    ["Cards", count(stats.cards)],
    ["Hits", count(stats.hits)],
    perBox
      ? ["Boxes with a hit", pct(stats.withHit / stats.openings)]
      : ["Known value", stats.priced ? usd(stats.gross) : "—"],
  ];
  return (
    <section className="bonusBreakdown" aria-label="Bonus packs">
      <div className="line">
        <BonusTag />
        <small>{perBox ? "Average per box" : "Included in totals"}</small>
      </div>
      <dl>
        {metrics.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p>
        {stats.hits
          ? "Hits: " +
            bonusVariants(stats)
              .map(([name, n]) => count(n) + " " + name)
              .join(" · ")
          : "No hits, base cards only."}
      </p>
    </section>
  );
}
export function resultText(o: Opening) {
  const r = o.result,
    box = catalog.bySku(o.sku),
    { model, demo: fictional } = box,
    bonus = bonusText(bonusStats([o])),
    bonusLine = bonus && "\n" + bonus;
  if (!fictional) {
    const pulls = o.packs
      .flat()
      .filter((c) => c.parallel !== "Base")
      .map((c) =>
        c.parallel === unresolved
          ? unresolved
          : cardTitle(box, c) + " · " + c.parallel,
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
      (pulls.join(" | ") || "All base cards") +
      bonusLine
    );
  }
  return (
    describe(o.unit, o.costs, snapshot(o.prices), model) +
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
      : "") +
    bonusLine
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
  const box = catalog.bySku(model.sku),
    real = !box.demo;
  const bonusCount = bonusPerBox(model);
  const groups: Record<string, number> = {
    Insert: 0,
    Parallel: 0,
    Hit: 0,
    Other: 0,
  };
  if (real)
    for (const o of history)
      for (const c of o.packs.flat()) {
        const group = box.groupOf(c.parallel);
        if (group) groups[group]++;
      }
  const metrics = real
    ? [
        ["Spent", usd(r.spend)],
        ["Cards", r.count],
        box.genericCards
          ? ["Inserts / other", groups.Insert + groups.Other]
          : ["Inserts", groups.Insert],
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
      {bonusCount > 0 && (
        <div className="bonusSession">
          <BonusTag />
          <span>
            {bonusText(r.bonus) ||
              "None opened yet. Each box includes " + bonusCount + "."}
          </span>
        </div>
      )}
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
  const box = catalog.bySku(o.sku),
    real = !box.demo,
    noPrices = real && o.result.count === o.result.missing;
  const r = o.result,
    ratio = roi(r.net - r.spend, r.spend),
    bonus = bonusStats([o]);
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
        {o.unit === "box"
          ? "Full box · " +
            plural(o.packs.length - bonus.packs, "pack") +
            (bonus.packs ? " + " + bonus.packs + " bonus" : "")
          : "Single pack"}{" "}
        · {r.count - r.missing}/{r.count} priced · {r.missing + " unpriced"} ·
        Seed {o.seed} · v{o.version}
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
                    {box.genericCards
                      ? "Generic slot"
                      : c.team + " · #" + c.number}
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
      <BonusBreakdown stats={bonus} />
      {view && (
        <Modal
          title="Card details"
          fictional={false}
          close={() => inspect(null)}
        >
          <div className="stage previewCard">
            <PlayerCard box={box} card={view} />
          </div>
          <h3>
            {!box.genericCards && "#" + view.number + " · "}
            {view.player}
          </h3>
          <p>
            {[cardTeam(box, view), view.parallel].filter(Boolean).join(" · ")}
          </p>
          {box.rateIndex.has(view.parallel) && (
            <p>
              {box.shortFormat} rate for this entire group · 1:
              {box.rateIndex
                .get(view.parallel)!
                .denominator.toLocaleString("en-US")}{" "}
              packs.{" "}
              {box.genericCards
                ? "This slot stands for the whole group. No player or card number is implied."
                : "Individual cards are sampled uniformly in this estimate."}
            </p>
          )}
        </Modal>
      )}
      <details open={expanded}>
        <summary>View all {r.count} cards and price sources</summary>
        {o.packs.map((pack, i) => (
          <div key={i}>
            {o.sources[i].kind === "bonus" ? (
              <h3 className="bonusHeader">
                <BonusTag />
                {o.sources[i].bonusPackId && o.sources[i].label}
                <small>
                  {plural(pack.length, "card")} ·{" "}
                  {plural(
                    pack.filter((c) => c.parallel !== "Base").length,
                    "hit",
                  )}
                </small>
              </h3>
            ) : (
              <h3>{o.sources[i].label}</h3>
            )}
            {pack.map((c, j) => {
              const price = o.prices[c.id];
              return (
                <div className="item" key={j}>
                  <div>
                    {real ? (
                      <button className="inspect" onClick={() => inspect(c)}>
                        {cardTitle(box, c)} · {c.parallel}
                      </button>
                    ) : (
                      <b>
                        #{c.number} {c.player} · {c.parallel}
                      </b>
                    )}
                    <p>
                      {real && !box.genericCards && c.team + " · "}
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
