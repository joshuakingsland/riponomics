"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Clock3,
  Box,
  SlidersHorizontal,
  Zap,
  Layers,
  FastForward,
  ArrowRight,
  RotateCcw,
  Database,
  PackageOpen,
  MoveRight,
  ChevronRight,
  Trash2,
} from "lucide-react";
import { type Costs, type Prices, cents, defaultCosts, total } from "./pricing";
import { type Unit } from "./engine";
import {
  bonusPerBox,
  catalog,
  defaultBox,
  defaultBoxPrices,
  demoBox,
  unresolved,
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
} from "./session";
import { Money, Badge, Modal, Share, AdSlot, usd, seed } from "./Common";
import { ArtworkCoverage, Pack, PlayerCard } from "./Artwork";
import { Fees, PricesPanel } from "./Settings";
import { Batch, Chase } from "./Experiments";
import { BonusTag, Score, OpeningResult, resultText } from "./Results";

const titles = {
  rip: "Pack simulator",
  simulate: "Box simulator",
  chase: "Chase calculator",
};
type Page = keyof typeof titles;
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
    unit: "pack",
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
  // Each box keeps its own session, prices and costs. Remounting the workspace
  // loads the state of the newly selected box.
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
  const [db, set] = useState(() => init(initial, box));
  const [ready, start] = useState(false),
    [storageError, fail] = useState(false);
  const [dialog, show] = useState<Dialog>(null);
  const [summary, summaryText] = useState("");
  const [input, edit] = useState<{ unit: Unit; text: string } | null>(null);
  const [fresh, resetStage] = useState(false);
  const [all, showAll] = useState(false);
  const { session, prices } = db;
  const unit = page === "rip" ? db.unit : "box";
  const latest = session.history[0],
    shown = session.shown;
  const active = latest && shown < latest.result.count;
  const opening = latest && !fresh && page === "rip";
  const card = latest?.packs.flat()[shown - 1];
  let packIndex = 0,
    offset = shown;
  while (latest && offset > latest.packs[packIndex].length)
    offset -= latest.packs[packIndex++].length;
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
          set({
            ...data,
            prices: restoredPrices,
            session: data.session.sku === m.sku ? restore(data.session) : empty,
          });
        } else if (matchMedia("(prefers-reduced-motion: reduce)").matches)
          set((prev) => ({ ...prev, motion: true }));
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
    if (!costs || !ready || active) return;
    const o = purchase(unit, costs, prices, seed(), m);
    set((prev) => ({ ...prev, session: add(prev.session, o) }));
    resetStage(false);
    showAll(false);
  }
  function advance(n: number) {
    set((prev) => ({ ...prev, session: reveal(prev.session, n) }));
  }
  const close = () => show(null);
  function share(s: string) {
    summaryText(s);
    show("Share summary");
  }
  const bonusCount = bonusPerBox(m);
  const isBox = unit === "box",
    covered = Object.keys(prices).length;
  const pack = latest?.packs[packIndex];
  const source = latest?.sources[packIndex];
  const beforeBonus = latest?.sources[packIndex + 1]?.kind === "bonus";
  const exp = { costs, prices, share, box };
  return (
    <main className={"width " + (db.motion ? "reduced" : "")}>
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
          aria-label="Session history"
          className="outline history"
          onClick={() => show("Session history")}
        >
          <Clock3 />
          <span>Session history</span>
        </button>
      </div>
      {storageError && (
        <p role="alert">
          Local storage is unavailable or full. New changes may be lost on
          refresh. Export any results you need and reset the session.
        </p>
      )}
      <div className={"workspace " + (page !== "rip" ? "analysis" : "")}>
        <section className="panel controls">
          {opening && active ? (
            <div className="inProgress">
              <h2>{isBox ? "Box" : "Pack"} in progress</h2>
              <p>
                {shown} of {latest.result.count} cards revealed. This {unit} is
                already counted in your session.
              </p>
              <progress
                aria-label="Cards revealed"
                value={shown}
                max={latest.result.count}
              />
            </div>
          ) : (
            <>
              {page === "rip" && (
                <div className="switch">
                  {(["pack", "box"] as const).map((u) => (
                    <button
                      key={u}
                      aria-pressed={unit === u}
                      disabled={!!active}
                      onClick={() => {
                        update({ unit: u });
                        if (unit !== u) resetStage(true);
                      }}
                    >
                      {u === "pack" ? <Layers /> : <Box />}
                      {u === "pack" ? "Pack" : "Box"}
                    </button>
                  ))}
                </div>
              )}
              <div className="costInput">
                <Money
                  label={(isBox ? "Box" : "Pack") + " price (USD)"}
                  value={value}
                  change={(text) => {
                    edit({ unit, text });
                    try {
                      update({
                        [unit]: { ...db[unit], price: cents(text) },
                      });
                    } catch {}
                  }}
                />
                <button className="link" onClick={() => show("Costs & fees")}>
                  <SlidersHorizontal />
                  Costs & fees
                </button>
              </div>
              {!costs && (
                <small role="alert">
                  Use 0 to 999999.99 with up to two decimals.
                </small>
              )}
            </>
          )}
          <div className="pay">
            <div className="line">
              <b>
                {opening && active ? "Already paid" : "Total cost"}
                {page !== "rip" ? " per box" : ""}
              </b>
              <strong>
                {opening && active
                  ? usd(latest.result.spend)
                  : costs
                    ? usd(total(costs))
                    : "—"}
              </strong>
            </div>
            {page === "rip" &&
              (active ? (
                <div className="reveal">
                  <button className="primary" onClick={() => advance(1)}>
                    {offset < pack.length
                      ? "Next card"
                      : beforeBonus
                        ? "Open bonus pack"
                        : "Next pack"}{" "}
                    <ArrowRight />
                  </button>
                  <div className="line">
                    <button onClick={() => advance(pack.length - offset || 1)}>
                      {offset === pack.length ? "Skip to next" : "Skip pack"}{" "}
                      <FastForward />
                    </button>
                    <button
                      onClick={() => {
                        advance(latest.result.count);
                        showAll(true);
                      }}
                    >
                      Reveal all <Layers />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  className="primary"
                  disabled={!costs || !ready}
                  onClick={rip}
                >
                  <Zap fill="currentColor" />
                  Rip {unit}
                </button>
              ))}
          </div>
        </section>
        {page === "simulate" ? (
          <Batch {...exp} />
        ) : page === "chase" ? (
          <Chase {...exp} />
        ) : (
          <section className="stage" aria-label="Card reveal">
            <div className="stageTop">
              {opening && source?.kind === "bonus" ? (
                <span className="bonus">
                  <BonusTag />
                  {(source.bonusPackId ? source.label + " · " : "") +
                    offset +
                    " / " +
                    pack.length}
                </span>
              ) : (
                <span>
                  <Layers />
                  {opening
                    ? (isBox ? "Pack " + (packIndex + 1) : "Card") +
                      " · " +
                      offset +
                      " / " +
                      pack.length
                    : isBox
                      ? m.packs +
                        " packs" +
                        (bonusCount ? " + " + bonusCount + " bonus" : "")
                      : m.regular.length + " cards"}
                </span>
              )}
              <button
                aria-label="Reduce motion"
                aria-pressed={db.motion}
                title="Reduce motion"
                onClick={() => update({ motion: !db.motion })}
              >
                <FastForward />
                <span>{db.motion ? "Motion off" : "Motion on"}</span>
              </button>
            </div>
            {opening ? (
              <div
                className="draw"
                key={latest.seed + "-" + shown}
                aria-live="polite"
              >
                <PlayerCard box={box} card={card} />
                <div className="priceTag">
                  {card.parallel !== "Base" && (
                    <b>
                      {card.parallel === unresolved
                        ? "Unresolved hit"
                        : card.parallel}
                    </b>
                  )}{" "}
                  {latest.prices[card.id]
                    ? usd(latest.prices[card.id].cents)
                    : isReal
                      ? box.rateIndex.has(card.parallel)
                        ? "Group 1:" +
                          box.rateIndex
                            .get(card.parallel)!
                            .denominator.toLocaleString("en-US") +
                          " packs"
                        : card.parallel === "Base"
                          ? "Base card"
                          : ""
                      : "Unpriced"}
                </div>
              </div>
            ) : (
              <div className="art">
                <Pack box={box} />
              </div>
            )}
            {opening && !active && (
              <button
                className="stageReset"
                aria-label="Show unopened pack"
                onClick={() => resetStage(true)}
              >
                <RotateCcw />
              </button>
            )}
          </section>
        )}
      </div>

      {page === "rip" && (
        <>
          <Score
            model={m}
            history={session.history}
            reset={() => show("Reset session?")}
          />
          {latest && !active && (
            <OpeningResult
              key={latest.seed}
              expanded={all}
              opening={latest}
              share={() => share(resultText(latest))}
            />
          )}
        </>
      )}
      {isReal && (
        <div className="coverage">
          {box.notes.coverage}.{" "}
          <a href="/how-it-works#box">
            Explore {box.genericCards ? "odds" : "checklist"} and sources{" "}
            <MoveRight />
          </a>
        </div>
      )}
      {isReal && !box.genericCards && <ArtworkCoverage box={box} />}
      <AdSlot />
      <div className="dataFoot">
        <button onClick={() => show("Price data")}>
          <Database />
          Price data · {covered}/{box.knownCards.length} priced <ChevronRight />
        </button>
        <span>
          Model v{m.version} · {m.sku}
        </span>
      </div>
      {dialog && (
        <Modal fictional={!isReal} title={dialog} close={close}>
          {dialog === "Costs & fees" && (
            <Fees
              costs={db[unit]}
              save={(c) => {
                update({ [unit]: c });
                close();
              }}
            />
          )}
          {dialog === "Price data" && (
            <PricesPanel
              box={box}
              prices={prices}
              initial={initial}
              save={(p) => {
                update({ prices: p });
                close();
              }}
            />
          )}
          {dialog === "Share summary" && <Share summary={summary} />}
          {dialog === "Session history" &&
            (!latest ? (
              <p>No openings yet. Rip a pack or box to start a session.</p>
            ) : (
              session.history.map((o, i) => (
                <details key={o.seed + "-" + i}>
                  <summary>
                    <PackageOpen /> {o.unit === "pack" ? "Pack" : "Box"} #
                    {session.history.length - i} · {usd(o.result.spend)} ·{" "}
                    {new Date(o.at).toLocaleString()}
                  </summary>
                  <OpeningResult
                    opening={o}
                    share={() => share(resultText(o))}
                  />
                </details>
              ))
            ))}
          {dialog === "Reset session?" && (
            <>
              <p>
                Clear all openings and session totals from this browser? Your
                prices and costs will be kept.
              </p>
              <div className="actions">
                <button className="outline" onClick={close}>
                  Cancel
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    update({ session: empty });
                    resetStage(true);
                    showAll(false);
                    close();
                  }}
                >
                  <Trash2 />
                  Reset session
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </main>
  );
}
