import { useState } from "react";
import { PlayerCard } from "./Artwork";
import { Modal } from "./Common";
import { Activity, Gift, RotateCcw, Share2, Star } from "lucide-react";
import { type Session, totals, type Opening } from "./session";
import { usd, pct } from "./Common";
import { roi, flags, type Quote } from "./pricing";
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
  type Box,
  type Card,
} from "./boxes";
import { demo, product, type Model } from "./model";

export type RankedPull = {
  card: Card;
  price: Quote | undefined;
  cents: number;
  packIndex: number;
  cardIndex: number;
  sourceLabel: string;
  isBonus: boolean;
};

const groupRank: Record<string, number> = {
  Hit: 4,
  Parallel: 3,
  Insert: 2,
  Other: 1,
  Base: 0,
};

/**
 * Flatten an opening's packs and sort all cards highest-to-lowest by market
 * value, with deterministic tie-breaking (rarity group, player, card number,
 * then original draw order). Unpriced cards always sort after priced cards.
 */
export function sortOpeningCards(
  o: Pick<Opening, "packs" | "prices" | "sources" | "sku">,
  box: Pick<Box, "groupOf"> = catalog.bySku(o.sku),
): RankedPull[] {
  const flat: RankedPull[] = [];
  o.packs.forEach((pack, packIndex) => {
    const src = o.sources[packIndex];
    const isBonus = src?.kind === "bonus";
    const sourceLabel = src?.label || (isBonus ? "Bonus pack" : "Pack " + (packIndex + 1));
    pack.forEach((card, cardIndex) => {
      const price = o.prices[card.id];
      flat.push({
        card,
        price,
        cents: price ? price.cents : -1,
        packIndex,
        cardIndex,
        sourceLabel,
        isBonus,
      });
    });
  });

  flat.sort((a, b) => {
    if (b.cents !== a.cents) return b.cents - a.cents;
    const ga = groupRank[box.groupOf(a.card.parallel) ?? "Base"] ?? 0;
    const gb = groupRank[box.groupOf(b.card.parallel) ?? "Base"] ?? 0;
    if (gb !== ga) return gb - ga;
    const byPlayer = a.card.player.localeCompare(b.card.player);
    if (byPlayer !== 0) return byPlayer;
    const byNumber = a.card.number.localeCompare(b.card.number, undefined, {
      numeric: true,
    });
    if (byNumber !== 0) return byNumber;
    if (a.packIndex !== b.packIndex) return a.packIndex - b.packIndex;
    return a.cardIndex - b.cardIndex;
  });

  return flat;
}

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
    const pulls = sortOpeningCards(o, box)
      .filter((p) => p.card.parallel !== "Base")
      .map((p) =>
        p.card.parallel === unresolved
          ? unresolved
          : cardTitle(box, p.card) +
            " · " +
            p.card.parallel +
            (p.price ? " (" + usd(p.price.cents) + ")" : ""),
      );
    return (
      describe(o.unit, o.costs, snapshot(o.prices), model) +
      "\nSeed " +
      o.seed +
      " • " +
      r.count +
      " cards • cost " +
      usd(r.spend) +
      (r.missing < r.count
        ? " • est. value " + usd(r.gross) + " • net " + usd(r.net)
        : "") +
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
  const hasPrices = r.count === 0 || r.missing < r.count;
  const metrics =
    real && !hasPrices
      ? [
          ["Spent", usd(r.spend)],
          ["Cards", r.count],
          ["Gross value", "—"],
          ["Net proceeds", "—"],
          ["Profit / loss", "Unknown"],
          ["Unpriced", r.missing],
        ]
      : [
          ["Spent", usd(r.spend)],
          ["Gross value", usd(r.gross)],
          ["Net proceeds", usd(r.net)],
          [
            "Profit / loss",
            r.missing
              ? "Unknown"
              : (gain > 0 ? "+" : "") + usd(gain),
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
          {r.missing
            ? "· Partial gross and net only. Unpriced cards are kept."
            : ""}{" "}
          {r.best &&
            " · Best priced card: " +
              r.best.player +
              " " +
              r.best.parallel +
              " (" +
              usd(r.highest) +
              ")"}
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
    noPrices = o.result.count === o.result.missing;
  const r = o.result,
    ratio = roi(r.net - r.spend, r.spend),
    bonus = bonusStats([o]);
  const ranked = sortOpeningCards(o, box);
  const gridCards = ranked.slice(0, o.unit === "box" ? 10 : 12);
  const nonBase = ranked.filter((p) => p.card.parallel !== "Base");
  const profit = r.profit;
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
          ["Total cost", usd(r.spend), ""],
          ["Gross value", noPrices ? "—" : usd(r.gross), ""],
          ["Net proceeds", noPrices ? "—" : usd(r.net), ""],
          [
            "Profit / loss",
            noPrices || profit === null
              ? "Unknown"
              : (profit > 0 ? "+" : "") + usd(profit),
            !noPrices && profit !== null && profit !== 0
              ? profit < 0
                ? "loss"
                : "gain"
              : "",
          ],
          [
            "ROI",
            noPrices || r.missing || ratio === null ? "—" : pct(ratio),
            !noPrices && !r.missing && ratio !== null && ratio !== 0
              ? ratio < 0
                ? "loss"
                : "gain"
              : "",
          ],
        ].map(([k, v, cls]) => (
          <div key={k}>
            <small>{k}</small>
            <strong className={cls}>{v}</strong>
          </div>
        ))}
      </div>

      {/* Post Chase Clarity–inspired visual pull grid sorted highest value first */}
      <div className="pullGridWrap">
        <div className="pullGridHead">
          <span>
            Cards 1–{gridCards.length} of {r.count} ·{" "}
            <strong>Highest value first</strong>
          </span>
        </div>
        <div className="pullGrid">
          {gridCards.map((p, idx) => (
            <button
              type="button"
              className="pullTile"
              key={p.card.id + "-" + p.packIndex + "-" + p.cardIndex + "-" + idx}
              onClick={() => inspect(p.card)}
            >
              <div className="pullCardFrame">
                <PlayerCard box={box} card={p.card} />
              </div>
              <div className="pullMeta">
                <b>{p.card.player}</b>
                <small>
                  {!box.genericCards ? "#" + p.card.number + " · " : ""}
                  {p.card.parallel === unresolved
                    ? "Unresolved hit"
                    : p.card.parallel}
                </small>
                <strong className="pullPrice">
                  {p.price ? usd(p.price.cents) : "Unpriced"}
                </strong>
              </div>
            </button>
          ))}
        </div>
      </div>

      {real && nonBase.length > 0 && (
        <div className="highlights">
          {nonBase.map((p, i) => (
            <button type="button" key={i} onClick={() => inspect(p.card)}>
              <small>
                {p.card.parallel === unresolved
                  ? "Unresolved hit"
                  : p.card.parallel}
                {p.price ? " · " + usd(p.price.cents) : ""}
              </small>
              <b>{p.card.player}</b>
              <span>
                {box.genericCards
                  ? p.sourceLabel
                  : p.card.team + " · #" + p.card.number}
              </span>
            </button>
          ))}
        </div>
      )}
      {!!r.missing && (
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
          fictional={box.demo}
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
            {[
              cardTeam(box, view),
              view.parallel,
              o.prices[view.id] ? usd(o.prices[view.id].cents) : "Unpriced",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {o.prices[view.id] && (
            <p>
              Market comp: {o.prices[view.id].source} · {o.prices[view.id].date}{" "}
              · {o.prices[view.id].provenance}
            </p>
          )}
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
        <summary>
          View all {r.count} cards (highest value first) and price sources
        </summary>
        {ranked.map((p, idx) => {
          const { card: c, price } = p;
          return (
            <div className="item" key={idx}>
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
                  {p.isBonus ? (
                    <span className="bonusHeader">
                      <BonusTag />
                      {p.sourceLabel}
                    </span>
                  ) : (
                    p.sourceLabel
                  )}
                  {" · "}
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
      </details>
    </section>
  );
}
