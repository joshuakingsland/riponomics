import { useMemo, useState } from "react";
import { PlayerCard } from "./Artwork";
import { artworkFor } from "./artworkLookup";
import { Modal } from "./Common";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type Session, totals, type Opening } from "./session";
import { usd, pct } from "./Common";
import { roi, flagNotes, type Quote } from "./pricing";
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

/**
 * An ordinary card of the base set. Series 1 files these under subsets such as
 * "Rookie" or "Team Card". In Topps Dynasty the "Base" version is itself an
 * autographed patch card, which the subset says, so it is not plain.
 */
export const isPlainBase = ({ parallel, subset }: Card) =>
  parallel === "Base" && !/auto|patch|relic|signature|material/i.test(subset);

/** Badge for a pulled card. Plain base cards never get one, at any price. */
export function pullTier(
  { card, cents }: Pick<RankedPull, "card" | "cents">,
  box: Pick<Box, "groupOf">,
): "chase" | "hit" | null {
  if (isPlainBase(card)) return null;
  if (cents >= 2500) return "chase";
  const group = card.parallel === "Base" ? null : box.groupOf(card.parallel);
  return cents >= 500 || group === "Hit" || group === "Parallel" ? "hit" : null;
}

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
      .filter((p) => !isPlainBase(p.card))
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
      (r.count === 1 ? " card" : " cards") +
      " • cost " +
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
          ["Best card", r.best ? usd(r.highest) : "—"],
          ["Unpriced", r.missing],
        ];
  return (
    <section className="score" aria-label="Your session">
      <div className="line">
        <h2>Your session</h2>
        <button disabled={!history.length} onClick={reset}>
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

type PullFilter = "all" | "hits" | "value5" | "pack";
const PAGE_SIZE = 20;

export function OpeningResult({
  opening: o,
  share,
  embedded = false,
}: {
  opening: Opening;
  share: () => void;
  embedded?: boolean;
}) {
  const [view, inspect] = useState<RankedPull | null>(null);
  const [filter, setFilter] = useState<PullFilter>("all");
  const [selectedPack, setSelectedPack] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);

  const box = catalog.bySku(o.sku);
  const real = !box.demo;
  const noPrices = o.result.count === o.result.missing;
  const r = o.result;
  const ratio = roi(r.net - r.spend, r.spend);
  const bonus = useMemo(() => bonusStats([o]), [o]);
  const ranked = useMemo(() => sortOpeningCards(o, box), [o, box]);
  const nonBase = useMemo(
    () => ranked.filter((p) => !isPlainBase(p.card)),
    [ranked],
  );
  const value5 = useMemo(
    () => ranked.filter((p) => p.cents >= 500),
    [ranked],
  );

  const filtered = useMemo(() => {
    if (filter === "hits") return nonBase;
    if (filter === "value5") return value5;
    if (filter === "pack") {
      return ranked
        .filter((p) => p.packIndex === selectedPack)
        .sort((a, b) => a.cardIndex - b.cardIndex);
    }
    return ranked;
  }, [filter, nonBase, value5, ranked, selectedPack]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const start = safePage * PAGE_SIZE;
  const viewArt = view && artworkFor(box)(view.card);
  const visible = filtered.slice(start, start + PAGE_SIZE);

  function switchFilter(next: PullFilter) {
    setFilter(next);
    setPageIdx(0);
  }

  const rangeText =
    filtered.length === 0
      ? "0 cards"
      : "Cards " +
        (start + 1) +
        "–" +
        Math.min(start + visible.length, filtered.length) +
        " of " +
        filtered.length;

  const inner = (
    <>
      {!embedded && (
        <>
          <div className="line">
            <h2>Latest opening</h2>
            <button type="button" className="link" onClick={share}>
              Share receipt
            </button>
          </div>
          <p className="openingMetaLine">
            {o.unit === "box"
              ? "Full box · " +
                plural(o.packs.length - bonus.packs, "pack") +
                (bonus.packs ? " + " + bonus.packs + " bonus" : "")
              : "Single pack"}{" "}
            · {r.count - r.missing}/{r.count} priced · Seed {o.seed}
          </p>
          <div className="metrics">
            {[
              ["Total cost", usd(r.spend), ""],
              ["Gross value", noPrices ? "—" : usd(r.gross), ""],
              ["Net proceeds", noPrices ? "—" : usd(r.net), ""],
              [
                "Profit / loss",
                noPrices || r.profit === null
                  ? "Unknown"
                  : (r.profit > 0 ? "+" : "") + usd(r.profit),
                !noPrices && r.profit !== null && r.profit !== 0
                  ? r.profit < 0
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
        </>
      )}

      {/* Filter & Pagination Bar */}
      <div className="pullToolbar">
        <div className="pullFilters" role="group" aria-label="Filter pulls">
          <button
            type="button"
            className={filter === "all" ? "active" : ""}
            onClick={() => switchFilter("all")}
          >
            All ({ranked.length})
          </button>
          <button
            type="button"
            className={filter === "hits" ? "active" : ""}
            onClick={() => switchFilter("hits")}
          >
            Hits &amp; Parallels ({nonBase.length})
          </button>
          <button
            type="button"
            className={filter === "value5" ? "active" : ""}
            onClick={() => switchFilter("value5")}
          >
            $5+ ({value5.length})
          </button>
          {o.packs.length > 1 && (
            <button
              type="button"
              className={filter === "pack" ? "active" : ""}
              onClick={() => switchFilter("pack")}
            >
              By Pack
            </button>
          )}
        </div>

        <div className="pullPager">
          {filter === "pack" && o.packs.length > 1 && (
            <select
              aria-label="Choose pack"
              className="packSelect"
              value={selectedPack}
              onChange={(e) => {
                setSelectedPack(Number(e.target.value));
                setPageIdx(0);
              }}
            >
              {o.packs.map((_, i) => (
                <option key={i} value={i}>
                  {o.sources[i]?.label || "Pack " + (i + 1)}
                </option>
              ))}
            </select>
          )}
          <span className="pullRange">
            {rangeText}
            {filter !== "pack" && (
              <>
                {" "}
                · <strong>Highest value first</strong>
              </>
            )}
          </span>
          {totalPages > 1 && (
            <div className="pagerBtns">
              <button
                type="button"
                aria-label="Previous page"
                disabled={safePage === 0}
                onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Visual Card Pull Grid (5 cols desktop / 2 cols mobile) */}
      {visible.length === 0 ? (
        <div className="emptyFilter">
          <p>No cards match this filter in this opening.</p>
          <button
            type="button"
            className="outline"
            onClick={() => switchFilter("all")}
          >
            Show all {plural(ranked.length, "card")}
          </button>
        </div>
      ) : (
        <div className="pullGrid">
          {visible.map((p, idx) => {
            const tier = pullTier(p, box);
            const isChase = tier === "chase";
            const isHit = tier === "hit";
            const tierCls = isChase
              ? " tierChase"
              : isHit
                ? " tierHit"
                : "";
            return (
              <button
                type="button"
                className={"pullTile" + tierCls}
                key={p.card.id + "-" + p.packIndex + "-" + p.cardIndex + "-" + idx}
                onClick={() => inspect(p)}
              >
                <div className="pullCardFrame">
                  <PlayerCard box={box} card={p.card} eager={safePage === 0 && idx < 5} />
                </div>
                <div className="pullMeta">
                  <b>{p.card.player}</b>
                  <small>
                    {!box.genericCards ? "#" + p.card.number + " · " : ""}
                    {p.card.parallel === unresolved
                      ? "Unresolved hit"
                      : p.card.parallel}
                  </small>
                  <strong
                    className={
                      "pullPrice" +
                      (p.cents >= 500 ? " high" : "") +
                      (isChase ? " chase" : "")
                    }
                  >
                    {p.price ? usd(p.price.cents) : "Unpriced"}
                  </strong>
                  {(isChase || isHit) && (
                    <span className={"pullBadge" + (isChase ? " chase" : "")}>
                      {isChase ? "CHASE" : "HIT"}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {bonus.packs > 0 && (
        <div className="bonusHeader">
          <BonusTag />
          <span>{plural(bonus.packs, "bonus pack")} opened in this box</span>
        </div>
      )}
      <BonusBreakdown stats={bonus} />

      <div className="stageFooterRow">
        <span className="openingMetaLine">
          {o.unit === "box"
            ? "Full box · " +
              plural(o.packs.length - bonus.packs, "pack") +
              (bonus.packs ? " + " + bonus.packs + " bonus" : "")
            : "Single pack"}{" "}
          · {r.count - r.missing}/{r.count} priced · Seed {o.seed}
        </span>
        <div className="stageFooterActions">
          <a href={"/how-it-works" + (real ? "#box" : "")}>
            Values &amp; model details
          </a>
          <button type="button" className="outline shareBtn" onClick={share}>
            Share receipt
          </button>
        </div>
      </div>

      {view && (
        <Modal
          title="Card details"
          fictional={box.demo}
          close={() => inspect(null)}
        >
          <div className="inspect">
            <PlayerCard box={box} card={view.card} eager />
            <div>
              <h3>{cardTitle(box, view.card)}</h3>
              <p>
                {cardTeam(box, view.card)}
                {cardTeam(box, view.card) ? " · " : ""}
                {view.card.parallel === unresolved
                  ? "Unresolved hit"
                  : view.card.parallel}
                {view.card.serial ? " /" + view.card.serial : ""}
              </p>
              <p className="inspectPrice">
                {view.price ? usd(view.price.cents) : "Unpriced"}
                {view.price?.source ? " · " + view.price.source : ""}
              </p>
              <p className="inspectOrigin">
                Pulled in {view.sourceLabel}
                {view.isBonus ? " (Bonus pack)" : ""}
                {view.price &&
                  flagNotes(view.price).map((note) => " · " + note)}
              </p>
              {viewArt?.kind === "simulated" && (
                <p className="inspectNote">
                  Photo shows the base card; this {viewArt.variant} has no photo
                  of its own.
                </p>
              )}
            </div>
          </div>
        </Modal>
      )}
    </>
  );

  return embedded ? (
    <div className="latest embedded">{inner}</div>
  ) : (
    <section className="panel latest">{inner}</section>
  );
}
