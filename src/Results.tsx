import { badgeThresholds, isPlainBase, pullTier } from "./badges";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { PlayerCard } from "./Artwork";
import { artworkFor } from "./artworkLookup";
import { cardGroupLabel, cardTypeWithRun, printRun } from "./cardType";
import { Modal } from "./Common";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type Session, type saleCounts, totals, type Opening } from "./session";
import { usd, pct } from "./Common";
import { priceSourceLabel, roi, flagNotes, type Costs } from "./pricing";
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
} from "./boxes";
import { demo, product, type Model } from "./model";

import { SingleAlternativeCallout } from "./SingleAlternativeCallout";
import {
  SWEAT_MS,
  SWEAT_POP,
  revealEnd,
  revealFx,
  revealSchedule,
  revealSound,
  type RevealMode,
} from "./revealFx";
import { playRipSound } from "./ripAudio";
import { tiltLeave, tiltMove } from "./RipFx";
import { sortOpeningCards, sortSessionCards, type RankedPull, type SessionPull } from "./sessionCards";

export { isPlainBase, pullTier, sortOpeningCards, type RankedPull };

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
/** One line on which cards make up net proceeds, and what is taken off. */
export function proceedsNote(
  { sellable, below, unpriced, unmodeled }: ReturnType<typeof saleCounts>,
  history: Opening[],
  /** Settings to describe before anything is opened. */
  current: Costs,
) {
  const rules = new Map(
    (history.length ? history.map((o) => o.costs) : [current]).map((c) => [
      [c.minimum, c.fee, c.outbound + c.supplies, c.bulk].join(),
      c,
    ]),
  );
  const [c] = rules.values();
  const mixed = rules.size > 1;
  const handling = c.outbound + c.supplies;
  // Packs and boxes can have their own selling settings.
  const rule = mixed
    ? "Net proceeds uses your separate pack and box selling settings"
    : "Net proceeds counts cards " +
      (c.minimum ? "≥ " + usd(c.minimum) : "at any price") +
      " after " +
      c.fee / 100 +
      "% fees & " +
      usd(handling) +
      "/card shipping & supplies" +
      (c.bulk !== null && c.minimum
        ? ", plus " + usd(c.bulk) + " for each cheaper card sold in bulk"
        : "");
  if (!history.length) return rule + ".";
  const bulk = history.some((o) => o.costs.bulk !== null) && below > 0;
  const missing = unpriced - unmodeled;
  const excluded = [
    ...(unmodeled ? [plural(unmodeled, "unmodeled hit")] : []),
    ...(missing ? [plural(missing, "unpriced card")] : []),
  ];
  return (
    rule +
    " (" +
    sellable +
    " sellable" +
    (bulk ? " · " + below + " sold in bulk" : "") +
    ")." +
    (excluded.length
      ? " " +
        excluded.join(" and ") +
        (unpriced === 1 ? " has" : " have") +
        " no price and " +
        (unpriced === 1 ? "adds" : "add") +
        " $0.00."
      : "")
  );
}
export const BonusTag = () => (
  <span className="bonusTag">
    Bonus pack
  </span>
);
/** Pack count and hits from bonus packs. `perBox` shows simulation averages. */
export function BonusBreakdown({
  box,
  stats,
  perBox = false,
}: {
  stats: BonusStats;
  box: Box;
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
              .map(([name, n]) => count(n) + " " + cardGroupLabel(box, name))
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
    bonus = bonusText(bonusStats([o]), box),
    bonusLine = bonus && "\n" + bonus;
  const { value, note } = sessionProfitDisplay(r.net, r.spend, r.missing);
  const ratio = roi(r.net - r.spend, r.spend);
  const ledger =
    ` • Spent ${usd(r.spend)} • Gross value ${usd(r.gross)} • Net proceeds ${usd(r.net)}` +
    ` • Profit / loss ${value}${note ? " (" + note + ")" : ""}` +
    ` • ROI ${ratio === null ? "—" : pct(ratio)}`;
  if (!fictional) {
    const pulls = sortOpeningCards(o, box)
      .filter((p) => !isPlainBase(p.card))
      .map((p) =>
        p.card.parallel === unresolved
          ? cardTypeWithRun(box, p.card)
          : cardTitle(box, p.card) +
            " · " +
            cardTypeWithRun(box, p.card) +
            (p.price ? " (" + usd(p.price.cents) + ")" : ""),
      );
    return (
      describe(o.unit, o.costs, snapshot(o.prices), model) +
      "\nSeed " +
      o.seed +
      " • " +
      r.count +
      (r.count === 1 ? " card" : " cards") +
      ledger +
      ".\n" +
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
    " cards" +
    ledger +
    (r.best
      ? " • best priced " +
        r.best.player +
        " " +
        cardTypeWithRun(box, r.best) +
        " " +
        usd(r.highest)
      : "") +
    bonusLine
  );
}
/**
 * Profit or loss as the Rip ledger counts it, with unpriced cards at $0. The
 * note says how many cards that leaves out.
 */
export function sessionProfitDisplay(
  net: number,
  spend: number,
  missing: number,
): { value: string; note: string | null } {
  const profit = net - spend;
  return {
    value: (profit > 0 ? "+" : "") + usd(profit),
    note: missing ? "excludes " + plural(missing, "unpriced card") : null,
  };
}
const profitClass = (profit: number) =>
  profit < 0 ? "loss" : profit > 0 ? "gain" : "";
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
    profit = sessionProfitDisplay(r.net, r.spend, r.missing);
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
          ["Profit / loss", profit.value],
          ["Unpriced", r.missing],
        ]
      : [
          ["Spent", usd(r.spend)],
          ["Gross value", usd(r.gross)],
          ["Net proceeds", usd(r.net)],
          ["Profit / loss", profit.value],
          ["Best card", r.best ? usd(r.highest) : "—"],
          ["Unpriced", r.missing],
        ];
  return (
    <section className="score" aria-label="Your session">
      <div className="line">
        <h2>Your session</h2>
        <button className="link" disabled={!history.length} onClick={reset}>
          Reset
        </button>
      </div>
      <div className="numbers">
        {metrics.map(([key, value]) => (
          <div key={key}>
            <small>{key}</small>
            <strong
              className={
                key === "Profit / loss" ? profitClass(r.net - r.spend) : ""
              }
            >
              {value}
            </strong>
            {key === "Profit / loss" && profit.note && (
              <span className="profitNote">{profit.note}</span>
            )}
          </div>
        ))}
      </div>
      {bonusCount > 0 && (
        <div className="bonusSession">
          <BonusTag />
          <span>
            {bonusText(r.bonus, box) ||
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
              cardTypeWithRun(box, r.best) +
              " (" +
              usd(r.highest) +
              ")"}
        </p>
      )}
    </section>
  );
}

type PullFilter = "all" | "hits" | "value" | "pack";
const PAGE_SIZE = 20;

export function OpeningResult({
  opening: o,
  share,
  embedded = false,
  reveal,
  revealed,
}: {
  opening: Opening;
  share: () => void;
  embedded?: boolean;
  /** Set only on the first appearance of a fresh rip. */
  reveal?: RevealMode;
  /** Called once that first reveal has finished. */
  revealed?: () => void;
}) {
  const box = catalog.bySku(o.sku);
  const real = !box.demo;
  const noPrices = o.result.count === o.result.missing;
  const r = o.result;
  const ratio = roi(r.net - r.spend, r.spend);
  const profit = sessionProfitDisplay(r.net, r.spend, r.missing);
  const bonus = useMemo(() => bonusStats([o]), [o]);
  const ranked = useMemo(() => sortOpeningCards(o, box), [o, box]);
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
                profit.value,
                profitClass(r.net - r.spend),
                profit.note,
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
            ].map(([k, v, cls, excluded]) => (
              <div key={k}>
                <small>{k}</small>
                <strong className={cls ?? ""}>{v}</strong>
                {excluded && <span className="profitNote">{excluded}</span>}
              </div>
            ))}
          </div>
        </>
      )}

      <PullGrid
        ranked={ranked}
        box={box}
        opening={o}
        reveal={reveal}
        revealed={revealed}
      />

      {bonus.packs > 0 && (
        <div className="bonusHeader">
          <BonusTag />
          <span>{plural(bonus.packs, "bonus pack")} opened in this box</span>
        </div>
      )}
      <BonusBreakdown box={box} stats={bonus} />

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
    </>
  );

  return embedded ? (
    <div className="latest embedded">{inner}</div>
  ) : (
    <section className="panel latest">{inner}</section>
  );
}

export function SessionResult({ history, box }: { history: Opening[]; box?: Box }) {
  const ranked = useMemo(() => sortSessionCards(history, box), [history, box]);
  if (!history.length) return null;
  return (
    <div className="latest embedded">
      <PullGrid ranked={ranked} box={box ?? catalog.bySku(history[0].sku)} />
    </div>
  );
}

/** Print run as a stamp. The card type beside it already says it in words. */
const SerialStamp = ({ run }: { run: number | null }) =>
  run ? (
    <span className="serialStamp" aria-hidden>
      /{run}
    </span>
  ) : null;

const TierStamp = ({ tier }: { tier: ReturnType<typeof pullTier> }) =>
  tier && (
    <span className={"pullBadge" + (tier === "chase" ? " chase" : "")}>
      {tier === "chase" ? "CHASE" : "HIT"}
    </span>
  );

/** Showcase of a rip's most valuable card and what the rip cost and returned. */
function TopPull({
  pull: { card, cents, sourceLabel, ...pull },
  result: { spend, net },
  box,
  open,
  delay,
}: {
  pull: RankedPull;
  result: Opening["result"];
  box: Box;
  open: () => void;
  /** Hold the showcase back until the grid has revealed its hits. */
  delay?: number;
}) {
  const tier = pullTier({ card, cents }, box);
  const team = cardTeam(box, card);
  return (
    <button
      type="button"
      className="topPull"
      onClick={open}
      data-sweat={delay === undefined ? undefined : ""}
      style={
        delay === undefined
          ? undefined
          : ({ "--d": delay + "ms" } as CSSProperties)
      }
    >
      <span className="topPullArt">
        <PlayerCard box={box} card={card} eager />
      </span>
      <span className="topPullText">
        <span className="topPullLabel">
          {tier ? "Hit of the rip" : "Top pull"}
        </span>
        <b className="topPullName">{card.player}</b>
        <span className="topPullType">
          {!box.genericCards ? "#" + card.number + " · " : ""}
          {cardTypeWithRun(box, card)}
        </span>
        <span className="topPullOrigin">
          {team ? team + " · " : ""}
          {sourceLabel}
          {pull.isBonus ? " (Bonus pack)" : ""}
        </span>
        <span className="topPullValue">
          <strong>{usd(cents)}</strong>
          <SerialStamp run={printRun(box, card)} />
          <TierStamp tier={tier} />
        </span>
      </span>
      <span className="topPullVerdict">
        <span>
          You spent <strong>{usd(spend)}</strong>
        </span>{" "}
        <span className="verdictArrow">→</span>{" "}
        <span>
          {"you'd net "}
          <strong className={profitClass(net - spend)}>{usd(net)}</strong>
        </span>
      </span>
    </button>
  );
}

function PullGrid({
  ranked,
  box,
  opening: o,
  reveal,
  revealed,
}: {
  ranked: (RankedPull | SessionPull)[];
  box: Box;
  opening?: Opening;
  reveal?: RevealMode;
  revealed?: () => void;
}) {
  const [view, inspect] = useState<RankedPull | null>(null);
  const [filter, setFilter] = useState<PullFilter>("all");
  const [selectedPack, setSelectedPack] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);

  const nonBase = useMemo(
    () => ranked.filter((p) => !isPlainBase(p.card)),
    [ranked],
  );
  const { hit } = badgeThresholds(box);
  const value = useMemo(
    () => nonBase.filter((p) => p.cents >= hit),
    [nonBase, hit],
  );

  const filtered = useMemo(() => {
    if (filter === "hits") return nonBase;
    if (filter === "value") return value;
    if (filter === "pack") {
      return ranked
        .filter((p) => p.packIndex === selectedPack)
        .sort((a, b) => a.cardIndex - b.cardIndex);
    }
    return ranked;
  }, [filter, nonBase, value, ranked, selectedPack]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const start = safePage * PAGE_SIZE;
  const viewArt = view && artworkFor(box)(view.card);
  const visible = filtered.slice(start, start + PAGE_SIZE);

  // Rarity treatment of each card shown and, on the first page of a fresh
  // rip, when each one appears. The plan is fixed at mount so it never replays.
  const fxs = useMemo(
    () => visible.map((p) => revealFx(p, box)),
    [visible, box],
  );
  const [plan] = useState(() => {
    if (!reveal) return null;
    const sweat = fxs.map((f) => f.sweat && reveal === "full");
    const delays = revealSchedule(sweat);
    const hasSweat = sweat.some(Boolean);
    const last = Math.max(0, ...delays.filter((_, i) => sweat[i]));
    return {
      mode: reveal,
      delays,
      sweat,
      end:
        reveal === "full"
          ? revealEnd(delays, sweat)
          : reveal === "flash"
            ? 1300
            : 0,
      top: hasSweat ? last + 250 : undefined,
      sound: revealSound(ranked.map((p) => revealFx(p, box))),
      soundAt: hasSweat ? last + SWEAT_MS * SWEAT_POP : 120,
    };
  });
  // True only while that first reveal plays. Changing filter or page ends it,
  // so no card is ever left waiting to appear.
  const [sweeping, setSweeping] = useState(plan !== null);
  const done = useRef(revealed);
  useEffect(() => {
    done.current = revealed;
  });
  useEffect(() => {
    if (!plan) return;
    const timers = [
      setTimeout(() => {
        setSweeping(false);
        done.current?.();
      }, plan.end + 60),
    ];
    const sound = plan.sound;
    if (sound) timers.push(setTimeout(() => playRipSound(sound), plan.soundAt));
    return () => timers.forEach(clearTimeout);
  }, [plan]);
  const live = sweeping ? plan : null;

  function switchFilter(next: PullFilter) {
    setFilter(next);
    setPageIdx(0);
    setSweeping(false);
  }

  // The list is sorted by value, so its first card is the best of the rip.
  const top = o && ranked.length > 1 && ranked[0].price ? ranked[0] : null;

  const rangeText =
    filtered.length === 0
      ? "0 cards"
      : "Cards " +
        (start + 1) +
        "–" +
        Math.min(start + visible.length, filtered.length) +
        " of " +
        filtered.length;

  return (
    <>
      {o && top && (
        <TopPull
          pull={top}
          result={o.result}
          box={box}
          open={() => inspect(top)}
          delay={live?.top}
        />
      )}
      {o && <SingleAlternativeCallout box={box} opening={o} />}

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
            className={filter === "value" ? "active" : ""}
            onClick={() => switchFilter("value")}
          >
            ${hit / 100}+ ({value.length})
          </button>
          {o && o.packs.length > 1 && (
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
          {filter === "pack" && o && o.packs.length > 1 && (
            <select
              aria-label="Choose pack"
              className="packSelect"
              value={selectedPack}
              onChange={(e) => {
                setSelectedPack(Number(e.target.value));
                setPageIdx(0);
                setSweeping(false);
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
                onClick={() => {
                  setPageIdx((p) => Math.max(0, p - 1));
                  setSweeping(false);
                }}
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={safePage >= totalPages - 1}
                onClick={() => {
                  setPageIdx((p) => Math.min(totalPages - 1, p + 1));
                  setSweeping(false);
                }}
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
          <p>No cards match this filter in this {o ? "opening" : "session"}.</p>
          <button
            type="button"
            className="outline"
            onClick={() => switchFilter("all")}
          >
            Show all {plural(ranked.length, "card")}
          </button>
        </div>
      ) : (
        <div className="pullGrid" data-reveal={live ? live.mode : undefined}>
          {visible.map((p, idx) => {
            const tier = pullTier(p, box);
            const isChase = tier === "chase";
            const tierCls = isChase
              ? " tierChase"
              : tier
                ? " tierHit"
                : "";
            const serial = printRun(box, p.card);
            const fx = fxs[idx];
            const shine = fx.tier !== "base";
            return (
              <button
                type="button"
                className={"pullTile" + tierCls}
                key={[ "ripIndex" in p ? p.ripIndex : idx, p.packIndex, p.cardIndex, p.card.id ].join("-")}
                onClick={() => inspect(p)}
                data-fx={shine ? fx.tier : undefined}
                data-chase={fx.chase ? "" : undefined}
                data-sweat={live?.sweat[idx] ? "" : undefined}
                style={
                  live
                    ? ({ "--d": live.delays[idx] + "ms" } as CSSProperties)
                    : undefined
                }
                onPointerMove={shine ? tiltMove : undefined}
                onPointerLeave={shine ? tiltLeave : undefined}
              >
                <div className="pullCardFrame">
                  <PlayerCard box={box} card={p.card} eager={safePage === 0 && idx < 5} />
                </div>
                <div className="pullMeta">
                  <b>{p.card.player}</b>
                  <small>
                    {!box.genericCards ? "#" + p.card.number + " · " : ""}
                    {cardTypeWithRun(box, p.card)}
                  </small>
                  <span className="pullLine">
                    <strong
                      className={
                        "pullPrice" +
                        (tier ? " high" : "") +
                        (isChase ? " chase" : "")
                      }
                    >
                      {p.price ? usd(p.price.cents) : "Unpriced"}
                    </strong>
                    <SerialStamp run={serial} />
                    {!p.price && (
                      <span className="pullExcluded">Excluded from totals</span>
                    )}
                  </span>
                </div>
                <TierStamp tier={tier} />
              </button>
            );
          })}
        </div>
      )}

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
                {cardTypeWithRun(box, view.card)}
              </p>
              <p className="inspectPrice">
                {view.price ? (
                  usd(view.price.cents)
                ) : (
                  <>
                    Unpriced <small>· excluded from totals</small>
                  </>
                )}
                {view.price?.source ? " · " + priceSourceLabel(view.price) : ""}
              </p>
              <p className="inspectOrigin">
                Pulled in {view.sourceLabel}
                {view.isBonus ? " (Bonus pack)" : ""}
                {view.price &&
                  flagNotes(view.price).map((note) => " · " + note)}
              </p>
              {!view.price && (
                <p className="inspectNote">
                  {view.card.parallel === unresolved
                    ? "This box guarantees a hit, but this one falls outside the autograph and relic subsets with published odds that we model. The exact card is unknown and any photo is only an example, so it gets no price and adds $0.00 to gross value and net proceeds."
                    : "There is no price on file for this card, so it adds $0.00 to gross value and net proceeds."}
                </p>
              )}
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
}
