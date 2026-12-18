"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import {
  Clock3,
  Box,
  SlidersHorizontal,
  Zap,
  Layers,
  RotateCcw,
  Database,
  Trash2,
} from "lucide-react";
import {
  type Costs,
  type Prices,
  cents,
  defaultCosts,
  roi,
  total,
} from "./pricing";
import { type Unit } from "./engine";
import {
  bonusPerBox,
  catalog,
  defaultBox,
  defaultBoxPrices,
  demoBox,
  type Box as CatalogBox,
} from "./boxes";
import { estimate } from "./model";
import { BoxSelector, readChoice, saveChoice } from "./BoxSelector";
import {
  type Session,
  serialize,
  restore,
  empty,
  add,
  purchase,
  reveal,
  totals,
} from "./session";
import { Money, Badge, Modal, Share, usd, pct, seed } from "./Common";
import { ArtworkCoverage, Pack } from "./Artwork";
import { OpeningResult, Score, resultText } from "./Results";

const Batch = dynamic(
  () => import("./Experiments").then((m) => m.Batch),
  { ssr: false },
);
const Chase = dynamic(
  () => import("./Experiments").then((m) => m.Chase),
  { ssr: false },
);
const Fees = dynamic(
  () => import("./Settings").then((m) => m.Fees),
  { ssr: false },
);
const PricesPanel = dynamic(
  () => import("./Settings").then((m) => m.PricesPanel),
  { ssr: false },
);

const titles = {
  rip: "Pack & Box Simulator",
  simulate: "Box Simulator",
  chase: "Chase Calculator",
};
type Page = keyof typeof titles;
type ScoreTab = "opening" | "session";
type Store = {
  session: Session;
  prices: Prices;
  pack: Costs;
  box: Costs;
  motion: boolean;
  unit: Unit;
};
type Dialog =
  | "Costs & fees"
  | "Session history"
  | "Reset session?"
  | "Share summary"
  | "Price data"
  | null;

function init(prices: Prices, { startingPrices }: CatalogBox): Store {
  return {
    session: empty,
    prices,
    pack: { ...defaultCosts, price: startingPrices.pack },
    box: { ...defaultCosts, price: startingPrices.box },
    motion: false,
    unit: "box",
  };
}

export default function Simulator({ initial }: { initial: Prices }) {
  const [box, select] = useState(defaultBox);
  useEffect(() => {
    const saved = readChoice();
    queueMicrotask(() => select(saved));
  }, []);
  function choose(id: string) {
    const next = catalog.get(id);
    saveChoice(next);
    select(next);
  }
  const boxPrices = useMemo(
    () => (box === demoBox ? initial : defaultBoxPrices(box)),
    [box, initial],
  );
  return (
    <>
      <BoxSelector catalog={catalog} box={box} choose={choose} />
      <Workspace key={box.id} box={box} initial={boxPrices} />
    </>
  );
}

function Workspace({ box, initial }: { box: CatalogBox; initial: Prices }) {
  const m = box.model;
  const key = "riponomics/" + m.sku + "/" + m.version;
  const isReal = !box.demo;
  const [page, setPage] = useState<Page>("rip");
  const [scoreTab, setScoreTab] = useState<ScoreTab>("opening");
  const [db, set] = useState(() => init(initial, box));
  const [ready, start] = useState(false);
  const [storageError, fail] = useState(false);
  const [dialog, show] = useState<Dialog>(null);
  const [summary, summaryText] = useState("");
  const [input, edit] = useState<{ unit: Unit; text: string } | null>(null);

  const { session, prices } = db;
  const unit = page === "rip" ? db.unit : "box";
  const latest = session.history[0];

  useEffect(() => {
    const route = () =>
      setPage(
        location.hash === "#chase"
          ? "chase"
          : location.hash === "#simulate"
            ? "simulate"
            : "rip",
      );
    route();
    window.addEventListener("hashchange", route);
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem(key);
        if (saved) {
          const data = JSON.parse(saved);
          const restoredPrices =
            data.prices && Object.keys(data.prices).length > 0
              ? data.prices
              : initial;
          const restoredSession =
            data.session?.sku === m.sku ? restore(data.session) : empty;
          set({
            ...data,
            prices: restoredPrices,
            session: restoredSession,
          });
        } else if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
          set((prev) => ({ ...prev, motion: true }));
        }
      } catch {
        fail(true);
      }
      start(true);
    });
    return () => window.removeEventListener("hashchange", route);
  }, [key, m, initial]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ ...db, session: serialize(db.session, m) }),
      );
      if (storageError) queueMicrotask(() => fail(false));
    } catch {
      queueMicrotask(() => fail(true));
    }
  }, [db, ready, storageError, key, m]);

  function update(patch: Partial<Store>) {
    set((prev) => ({ ...prev, ...patch }));
  }

  const value =
    input?.unit === unit ? input.text : (db[unit].price / 100).toFixed(2);
  let costs: Costs | null = null;
  try {
    costs = { ...db[unit], price: cents(value) };
  } catch {}

  function rip() {
    if (!costs || !ready) return;
    const o = purchase(unit, costs, prices, seed(), m);
    // Instant full reveal (Post Chase Clarity flow)
    set((prev) => ({
      ...prev,
      session: reveal(add(prev.session, o), o.result.count),
    }));
    setScoreTab("opening");
  }

  const close = () => show(null);
  function share(s: string) {
    summaryText(s);
    show("Share summary");
  }

  const bonusCount = bonusPerBox(m);
  const isBox = unit === "box";
  const covered = Object.keys(prices).length;
  const exp = { costs, prices, share, box };

  // Compute active scoreboard metrics (This opening vs Session totals)
  const sessionTotals = useMemo(() => totals(session.history), [session.history]);
  const activeSpend =
    scoreTab === "opening"
      ? latest
        ? latest.result.spend
        : 0
      : sessionTotals.spend;
  const activeGross =
    scoreTab === "opening"
      ? latest
        ? latest.result.gross
        : null
      : session.history.length
        ? sessionTotals.gross
        : null;
  const activeNet =
    scoreTab === "opening"
      ? latest
        ? latest.result.net
        : null
      : session.history.length
        ? sessionTotals.net
        : null;
  const activeMissing =
    scoreTab === "opening"
      ? latest
        ? latest.result.missing
        : 0
      : sessionTotals.missing;
  const activeCount =
    scoreTab === "opening"
      ? latest
        ? latest.result.count
        : 0
      : sessionTotals.count;
  const activeNoPrices = activeCount > 0 && activeCount === activeMissing;
  const activeProfit =
    activeNet !== null && !activeNoPrices
      ? activeNet - activeSpend
      : null;
  const activeRoi =
    activeNet !== null && activeSpend > 0 && !activeNoPrices
      ? roi(activeNet - activeSpend, activeSpend)
      : null;

  const readyCards = Math.min(5, isBox ? 5 : box.cardsPerPack);

  return (
    <main className={"width " + (db.motion ? "reduced" : "")}>
      {storageError && (
        <p role="alert" className="storageAlert">
          Local storage is unavailable or full. New changes may be lost on
          refresh. Export any results you need and reset the session.
        </p>
      )}

      {page === "rip" ? (
        <>
          {/* Compact Product / Price / Tools Strip (Post Chase Clarity style) */}
          <section className="configStrip" aria-label="Opening configuration">
            <div className="configField">
              <span className="configLabel">Product</span>
              <div className="switch compact">
                {(["pack", "box"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    className={db.unit === u ? "active" : ""}
                    onClick={() => {
                      update({ unit: u });
                      edit(null);
                    }}
                  >
                    {u === "pack" ? <Layers /> : <Box />}
                    {u === "pack" ? "Pack" : "Box"}
                  </button>
                ))}
              </div>
            </div>

            <div className="configField priceField">
              <Money
                label={isBox ? "Box price (USD)" : "Pack price (USD)"}
                value={value}
                change={(text) => {
                  edit({ unit, text });
                  try {
                    update({ [unit]: { ...db[unit], price: cents(text) } });
                  } catch {}
                }}
              />
            </div>

            <div className="configTools">
              <button
                type="button"
                className="toolBtn"
                onClick={() => show("Costs & fees")}
              >
                <SlidersHorizontal />
                Costs &amp; fees
              </button>
              <button
                type="button"
                className="toolBtn"
                onClick={() => show("Price data")}
              >
                <Database />
                Price data · {covered}/{box.knownCards.length}
              </button>
              <button
                type="button"
                className="toolBtn"
                aria-label="Session history"
                onClick={() => show("Session history")}
              >
                <Clock3 />
                History ({session.history.length})
              </button>
            </div>
          </section>

          {/* Main Rip Stage Card — Immediately Above the Fold! */}
          <section className="ripStage" aria-label="Rip simulator stage">
            <div className="ripStageHead">
              <div className="ripStageTitle">
                <h2>
                  {isBox
                    ? box.format +
                      " (" +
                      box.packsPerBox +
                      " packs × " +
                      box.cardsPerPack +
                      ")"
                    : "Single pack (" + box.cardsPerPack + " cards)"}
                </h2>
                <div className="ripStageLinks">
                  {isReal ? (
                    <a href="/how-it-works#box" className="badge realBadge">
                      {estimate}
                    </a>
                  ) : (
                    <Badge />
                  )}
                  <a href="#simulate">Pull rates</a>
                  <a href="/how-it-works#box">Checklist &amp; sources</a>
                  {bonusCount > 0 && isBox && (
                    <span className="bonusInlineNote">
                      +{bonusCount} bonus{" "}
                      {bonusCount === 1 ? "pack" : "packs"}
                    </span>
                  )}
                </div>
              </div>

              <div className="ripCtaWrap">
                <button
                  type="button"
                  className="primary ripCta"
                  disabled={!costs || !ready}
                  onClick={rip}
                >
                  <Zap />
                  {isBox ? "Rip box" : "Rip pack"}
                </button>
                <small className="ripCtaSub">
                  1 {isBox ? "box" : "pack"} ·{" "}
                  {costs ? usd(total(costs)) : "—"} simulated · Tap to rip
                </small>
              </div>
            </div>

            {/* Unified This Opening / Session Totals Bar */}
            <div className="stageScoreBar">
              <div className="scoreToggle" role="tablist" aria-label="Stats view">
                <button
                  type="button"
                  role="tab"
                  aria-selected={scoreTab === "opening"}
                  className={scoreTab === "opening" ? "active" : ""}
                  onClick={() => setScoreTab("opening")}
                >
                  This opening
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={scoreTab === "session"}
                  className={scoreTab === "session" ? "active" : ""}
                  onClick={() => setScoreTab("session")}
                >
                  Session totals
                  {session.history.length > 0 && (
                    <span className="countPill">{session.history.length}</span>
                  )}
                </button>
                {session.history.length > 0 && (
                  <button
                    type="button"
                    className="resetMini"
                    aria-label="Reset"
                    onClick={() => show("Reset session?")}
                  >
                    <RotateCcw />
                    Reset
                  </button>
                )}
              </div>

              <div className="numbers stageNumbers">
                <div>
                  <small>Simulated spend</small>
                  <strong>{usd(activeSpend)}</strong>
                </div>
                <div>
                  <small>Estimated card value</small>
                  <strong>
                    {activeGross === null || activeNoPrices
                      ? "—"
                      : usd(activeGross)}
                  </strong>
                </div>
                <div>
                  <small>Net after fees</small>
                  <strong>
                    {activeNet === null || activeNoPrices
                      ? "—"
                      : usd(activeNet)}
                  </strong>
                </div>
                <div>
                  <small>Difference / ROI</small>
                  <strong
                    className={
                      !activeNoPrices &&
                      activeProfit !== null &&
                      activeProfit !== 0
                        ? activeProfit < 0
                          ? "loss"
                          : "gain"
                        : ""
                    }
                  >
                    {activeProfit === null || activeNoPrices
                      ? "—"
                      : (activeProfit > 0 ? "+" : "") + usd(activeProfit)}
                    {activeRoi !== null && (
                      <span className="roiTag"> ({pct(activeRoi)})</span>
                    )}
                  </strong>
                </div>
              </div>
            </div>

            {/* Card Grid Area */}
            {latest ? (
              <OpeningResult
                key={latest.seed + "-" + session.history.length}
                opening={latest}
                share={() => share(resultText(latest))}
                embedded
              />
            ) : (
              <div className="readyStage">
                <div className="readyBoxCol">
                  <Pack box={box} />
                </div>
                <div className="readyCardsCol">
                  <p className="readyPrompt">
                    Ready to rip <strong>{box.setName}</strong> — every card is
                    a real verified photo priced from Dec 2026 SportsCardsPro
                    comps, sorted highest value first.
                  </p>
                  <div className="readyBackGrid">
                    {Array.from({ length: readyCards }, (_, i) => (
                      <button
                        key={i}
                        type="button"
                        className="cardBackSlot"
                        disabled={!costs || !ready}
                        onClick={rip}
                      >
                        <div className="cardBackInner">
                          <span className="cardBackLogo">RIPONOMICS</span>
                          <small>{box.year}</small>
                        </div>
                        <span className="cardBackLabel">Card {i + 1}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>

          <div className="coverageFoot">
            <ArtworkCoverage box={box} />
          </div>
        </>
      ) : (
        <>
          <div className="heading">
            <div>
              <h1>{titles[page]}</h1>
              {isReal ? (
                <a href="/how-it-works#box" className="badge realBadge">
                  {estimate}
                </a>
              ) : (
                <Badge />
              )}
            </div>
            <button
              type="button"
              aria-label="Session history"
              className="outline history"
              onClick={() => show("Session history")}
            >
              <Clock3 />
              <span>Session history</span>
            </button>
          </div>
          <div className="workspace analysis">
            <section className="panel controls">
              <div className="line">
                <label className="grow">
                  Box price (USD)
                  <Money
                    label=""
                    value={value}
                    change={(text) => {
                      edit({ unit: "box", text });
                      try {
                        update({ box: { ...db.box, price: cents(text) } });
                      } catch {}
                    }}
                  />
                </label>
              </div>
              <button
                type="button"
                className="outline full"
                onClick={() => show("Costs & fees")}
              >
                <SlidersHorizontal /> Costs &amp; fees
              </button>
              <button
                type="button"
                className="outline full"
                onClick={() => show("Price data")}
              >
                <Database /> Price data · {covered}/{box.knownCards.length} priced
              </button>
            </section>
            {page === "simulate" ? <Batch {...exp} /> : <Chase {...exp} />}
          </div>
          <Score
            history={session.history}
            model={m}
            reset={() => show("Reset session?")}
          />
        </>
      )}

      {dialog === "Costs & fees" && (
        <Modal title="Costs & fees" fictional={box.demo} close={close}>
          <Fees
            costs={db[unit]}
            save={(c) => {
              update({ [unit]: c });
              close();
            }}
          />
        </Modal>
      )}
      {dialog === "Price data" && (
        <Modal title="Price data" fictional={box.demo} close={close}>
          <PricesPanel
            box={box}
            prices={prices}
            initial={initial}
            save={(p) => {
              update({ prices: p });
              close();
            }}
          />
        </Modal>
      )}
      {dialog === "Session history" && (
        <Modal title="Session history" fictional={box.demo} close={close}>
          {!session.history.length ? (
            <p>No openings yet in this session.</p>
          ) : (
            <div className="historyList">
              {session.history.map((o, i) => (
                <div key={i} className="historyRow">
                  <div>
                    <b>
                      {o.unit === "box" ? "Hobby Box" : "Single Pack"} · Seed{" "}
                      {o.seed}
                    </b>
                    <small>
                      {o.result.count} cards · Spent {usd(o.result.spend)} ·
                      Gross {usd(o.result.gross)}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="link"
                    onClick={() => share(resultText(o))}
                  >
                    Share
                  </button>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
      {dialog === "Reset session?" && (
        <Modal title="Reset session?" fictional={box.demo} close={close}>
          <p>
            Clears your {session.history.length} saved opening
            {session.history.length === 1 ? "" : "s"} for {box.setName}. Your
            custom prices and fees stay saved.
          </p>
          <div className="line">
            <button type="button" className="outline" onClick={close}>
              Cancel
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                update({ session: empty });
                close();
              }}
            >
              <Trash2 /> Reset session
            </button>
          </div>
        </Modal>
      )}
      {dialog === "Share summary" && (
        <Modal title="Share summary" fictional={box.demo} close={close}>
          <Share summary={summary} />
        </Modal>
      )}
    </main>
  );
}
