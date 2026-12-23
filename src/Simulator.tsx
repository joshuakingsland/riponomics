"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { SlidersHorizontal, Volume2, VolumeX, Zap } from "lucide-react";
import {
  RIP_MS,
  SLIDE_AT,
  TEAR_AT,
  readFastRip,
  saveFastRip,
  type RevealMode,
} from "./revealFx";
import {
  isRipSoundEnabled,
  playRipSound,
  setRipSoundEnabled,
  unlockRipAudio,
} from "./ripAudio";
import { preloadRipArt, RipFx } from "./RipFx";
import {
  type Costs,
  type Prices,
  cents,
  roi,
  total,
} from "./pricing";
import { type Unit } from "./engine";
import { packLayout, plural } from "./stats";
import {
  type Store,
  compactStorage,
  decodeStore,
  encodeStore,
  freshStore,
  storeKey,
} from "./storage";
import {
  bonusPerBox,
  catalog,
  defaultBox,
  defaultBoxPrices,
  demoBox,
  type Box as CatalogBox,
} from "./boxes";
import { BoxSelector, readChoice, saveChoice } from "./BoxSelector";
import {
  MAX_HISTORY,
  empty,
  add,
  purchase,
  reveal,
  saleCounts,
  totals,
  withResale,
} from "./session";
import {
  Money,
  Badge,
  Modal,
  Share,
  onNavigate,
  usd,
  pct,
  seed,
} from "./Common";
import { ArtworkCoverage, Pack } from "./Artwork";
import {
  OpeningResult,
  SessionResult,
  Score,
  proceedsNote,
  resultText,
} from "./Results";
import { ShareRipModal } from "./ShareRipModal";

/** Stands in for an analysis panel while its code loads. */
function PanelLoading({ title, fields }: { title: string; fields: number }) {
  return (
    <section className="panel experiment panelLoading" aria-busy="true">
      <h2>{title}</h2>
      <p role="status">Loading…</p>
      <div className="pair" aria-hidden>
        {Array.from({ length: fields }, (_, i) => (
          <span key={i} className="loadingField" />
        ))}
      </div>
      <div className="metrics" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="loadingFigure" />
        ))}
      </div>
    </section>
  );
}
const loadExperiments = () => import("./Experiments");
const Batch = dynamic(() => loadExperiments().then((m) => m.Batch), {
  ssr: false,
  loading: () => <PanelLoading title="Box simulations" fields={2} />,
});
const Chase = dynamic(() => loadExperiments().then((m) => m.Chase), {
  ssr: false,
  loading: () => <PanelLoading title="Choose your chase" fields={4} />,
});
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
type Dialog =
  | "Settings"
  | "Costs & fees"
  | "Session history"
  | "Reset session?"
  | "Share summary"
  | "Share rip"
  | "Price data";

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
  const key = storeKey(box);
  const isReal = !box.demo;
  const [page, setPage] = useState<Page>("rip");
  const [scoreTab, setScoreTab] = useState<ScoreTab>("opening");
  const [db, set] = useState(() => freshStore(initial, box));
  const [ready, start] = useState(false);
  // Fetch the real pack artwork now so the first tear never shows a blank.
  useEffect(() => preloadRipArt(box), [box]);
  const [storageError, fail] = useState(false);
  // Dialogs opened from another dialog stack up, so closing one returns to it.
  const [dialogs, stack] = useState<Dialog[]>([]);
  const dialog = dialogs.at(-1);
  const [summary, summaryText] = useState("");
  const [input, edit] = useState<{ unit: Unit; text: string } | null>(null);

  const { session, prices } = db;
  const unit = page === "rip" ? db.unit : "box";
  // Saved rips keep the costs they were made with. Everything shown uses the
  // current selling settings, so the totals always follow from them.
  const history = useMemo(
    () => withResale(session.history, { pack: db.pack, box: db.box }),
    [session.history, db.pack, db.box],
  );
  const latest = history[0];

  useEffect(
    () =>
      onNavigate(() => {
        stack([]);
        // A price left invalid must not block the next page out of sight.
        edit(null);
      }),
    [],
  );

  // Fetch the other tabs' code once this page is idle, so opening them
  // does not wait for the network.
  useEffect(() => {
    const load = () => void loadExperiments().catch(() => {});
    if (!window.requestIdleCallback) {
      const timer = setTimeout(load, 2000);
      return () => clearTimeout(timer);
    }
    const idle = requestIdleCallback(load, { timeout: 4000 });
    return () => cancelIdleCallback(idle);
  }, []);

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
        compactStorage(localStorage, catalog.boxes, (b) =>
          b === box ? initial : defaultBoxPrices(b),
        );
        const saved = localStorage.getItem(key);
        if (saved) set(decodeStore(saved, box, initial));
        else if (matchMedia("(prefers-reduced-motion: reduce)").matches)
          set((prev) => ({ ...prev, motion: true }));
      } catch {
        fail(true);
      }
      start(true);
    });
    return () => window.removeEventListener("hashchange", route);
  }, [key, box, initial]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(key, encodeStore(db, box, initial));
      if (storageError) queueMicrotask(() => fail(false));
    } catch {
      queueMicrotask(() => fail(true));
    }
  }, [db, ready, storageError, key, box, initial]);

  function update(patch: Partial<Store>) {
    set((prev) => ({ ...prev, ...patch }));
  }

  const value =
    input?.unit === unit ? input.text : (db[unit].price / 100).toFixed(2);
  let costs: Costs | null = null;
  try {
    costs = { ...db[unit], price: cents(value) };
  } catch {}

  // Reveal preferences live in their own storage keys, not the saved store.
  const [fastRip, setFastRip] = useState(false);
  const [sound, setSound] = useState(false);
  useEffect(() => {
    queueMicrotask(() => {
      setFastRip(readFastRip());
      setSound(isRipSoundEnabled());
    });
  }, []);
  // The pack tear playing for a rip that is already saved, and the rip whose
  // cards are still to get their first reveal in the grid.
  const [tearing, setTearing] = useState<{ seed: number; box: boolean } | null>(
    null,
  );
  const [fresh, setFresh] = useState<{ seed: number; mode: RevealMode } | null>(
    null,
  );
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  /** Ends the pack tear and shows the rip's cards. */
  function finishTear(seed: number, mode: RevealMode) {
    clearTimers();
    setTearing(null);
    setFresh({ seed, mode });
  }
  function skipTear() {
    if (tearing) finishTear(tearing.seed, "flash");
  }
  function showTab(tab: ScoreTab) {
    clearTimers();
    setTearing(null);
    setFresh(null);
    setScoreTab(tab);
  }

  function rip() {
    if (tearing) return skipTear();
    if (!costs || !ready) return;
    unlockRipAudio();
    const o = purchase(unit, costs, prices, seed(), m);
    // Saved and fully revealed at once, so leaving mid-animation loses nothing.
    set((prev) => ({
      ...prev,
      session: reveal(add(prev.session, o), o.result.count),
    }));
    setScoreTab("opening");
    clearTimers();
    const still =
      db.motion ||
      (typeof matchMedia === "function" &&
        matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (still || fastRip) {
      setTearing(null);
      setFresh({ seed: o.seed, mode: still ? "still" : "flash" });
      return;
    }
    setFresh(null);
    setTearing({ seed: o.seed, box: o.unit === "box" });
    timers.current = [
      setTimeout(() => playRipSound("tear"), TEAR_AT),
      setTimeout(() => playRipSound("slide"), SLIDE_AT),
      setTimeout(() => finishTear(o.seed, "full"), RIP_MS),
    ];
  }

  function toggleFastRip() {
    const next = !fastRip;
    setFastRip(next);
    saveFastRip(next);
    if (next) skipTear();
  }
  function toggleSound() {
    const next = !sound;
    setSound(next);
    setRipSoundEnabled(next);
    if (next) unlockRipAudio();
  }

  const show = (next: Dialog) => stack((prev) => [...prev, next]);
  const close = () => stack((prev) => prev.slice(0, -1));
  function closeSettings() {
    // Never leave the rip button disabled by a price that is out of sight.
    if (!costs) edit(null);
    close();
  }
  function share(s: string) {
    summaryText(s);
    show("Share summary");
  }

  const bonusCount = bonusPerBox(m);
  const isBox = unit === "box";
  const coverage =
    Object.keys(prices).length.toLocaleString("en-US") +
    "/" +
    box.knownCards.length.toLocaleString("en-US");
  const exp = { costs, prices, share, box };

  // Ledger of the active tab (this rip or the whole session)
  const scope = useMemo(
    () => (scoreTab === "opening" ? history.slice(0, 1) : history),
    [history, scoreTab],
  );
  const ledger = useMemo(() => totals(scope), [scope]);
  const note = useMemo(
    () => proceedsNote(saleCounts(scope), scope, db[unit]),
    [scope, db, unit],
  );
  const activeSpend = ledger.spend;
  const priced = ledger.count > ledger.missing;
  const activeProfit = priced ? ledger.net - activeSpend : null;
  const activeRoi =
    activeProfit === null ? null : roi(activeProfit, activeSpend);

  const resultClass = !activeProfit ? "" : activeProfit < 0 ? "loss" : "gain";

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
          <section className="actionStrip" aria-label="Opening configuration">
            <div className="switch">
              {(["pack", "box"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  className={db.unit === u ? "active" : ""}
                  aria-pressed={db.unit === u}
                  onClick={() => {
                    update({ unit: u });
                    edit(null);
                  }}
                >
                  {u === "pack" ? "Pack" : "Box"}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="primary ripCta"
              disabled={!costs || !ready}
              onClick={rip}
            >
              {isBox ? "Rip box" : "Rip pack"}
            </button>
            <button
              type="button"
              className="settingsBtn"
              aria-label="Settings"
              onClick={() => show("Settings")}
            >
              <SlidersHorizontal />
            </button>
          </section>

          <section className="ripStage" aria-label="Rip simulator stage">
            <div className="ripStageHead">
              <div className="ripStageTitle">
                <h2>
                  {isBox
                    ? box.format +
                      " (" +
                      packLayout(box) +
                      ")"
                    : "Single pack (" + plural(box.cardsPerPack, "card") + ")"}
                </h2>
                <div className="ripStageLinks">
                  {!isReal && <Badge />}
                  <a href="#simulate">Pull rates</a>
                  <a href="/how-it-works#box">Checklist &amp; sources</a>
                  {bonusCount > 0 && isBox && (
                    <span className="bonusInlineNote">
                      +{bonusCount} bonus{" "}
                      {bonusCount === 1 ? "pack" : "packs"}
                    </span>
                  )}
                </div>
                <div className="ripPrefs" role="group" aria-label="Rip effects">
                  <button
                    type="button"
                    className="ripPref"
                    aria-pressed={fastRip}
                    title="Skip the pack opening animation"
                    onClick={toggleFastRip}
                  >
                    <Zap aria-hidden />
                    Fast rip
                  </button>
                  <button
                    type="button"
                    className="ripPref"
                    aria-pressed={sound}
                    aria-label="Sound effects"
                    title={sound ? "Sound effects on" : "Sound effects off"}
                    onClick={toggleSound}
                  >
                    {sound ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
                  </button>
                </div>
              </div>
            </div>

            <div className="stageScoreBar">
              <div className="scoreToggle" role="tablist" aria-label="Stats view">
                <button
                  type="button"
                  role="tab"
                  aria-selected={scoreTab === "opening"}
                  className={scoreTab === "opening" ? "active" : ""}
                  onClick={() => showTab("opening")}
                >
                  This rip
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={scoreTab === "session"}
                  className={scoreTab === "session" ? "active" : ""}
                  onClick={() => showTab("session")}
                >
                  Session
                </button>
              </div>
              {latest && (
                <div className="scoreActions">
                  <button
                    type="button"
                    className="resetMini"
                    aria-label="Reset"
                    onClick={() => show("Reset session?")}
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    className="shareRip"
                    onClick={() => show("Share rip")}
                  >
                    Share rip
                  </button>
                </div>
              )}

              <div className="numbers stageNumbers">
                <div>
                  <small>Spent</small>
                  <strong>{usd(activeSpend)}</strong>
                </div>
                <div>
                  <small>Gross value</small>
                  <strong>{priced ? usd(ledger.gross) : "—"}</strong>
                </div>
                <div>
                  <small>Net proceeds</small>
                  <strong>{priced ? usd(ledger.net) : "—"}</strong>
                </div>
                <div>
                  <small>Profit / loss</small>
                  <strong className={resultClass}>
                    {activeProfit === null
                      ? "—"
                      : (activeProfit > 0 ? "+" : "") + usd(activeProfit)}
                  </strong>
                </div>
                <div>
                  <small>ROI</small>
                  <strong className={resultClass}>
                    {activeRoi === null ? "—" : pct(activeRoi)}
                  </strong>
                </div>
              </div>
            </div>
            <p className="ledgerNote">{note}</p>

            {/* Card Grid Area */}
            {latest && scoreTab === "session" ? (
              <SessionResult history={history} />
            ) : latest && tearing?.seed === latest.seed ? (
              <RipFx
                box={box}
                isBox={tearing.box}
                cards={latest.result.count}
                skip={skipTear}
              />
            ) : latest ? (
              <OpeningResult
                key={latest.seed + "-" + history.length}
                opening={latest}
                share={() => share(resultText(latest))}
                embedded
                reveal={fresh?.seed === latest.seed ? fresh.mode : undefined}
                revealed={() => setFresh(null)}
              />
            ) : (
              <div className="readyStage">
                <div className="readyBoxCol">
                  <Pack box={box} />
                </div>
                <div className="readyCardsCol">
                  <p className="readyPrompt">
                    Rip one {isBox ? "box" : "pack"} of{" "}
                    <strong>{box.setName}</strong>
                    {costs && " for " + usd(total(costs))}. Cards are sorted
                    highest value first.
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
              {!isReal && <Badge />}
            </div>
            <button
              type="button"
              aria-label="Session history"
              className="outline history"
              onClick={() => show("Session history")}
            >
              Session history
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
                Costs &amp; fees
              </button>
              <button
                type="button"
                className="outline full"
                onClick={() => show("Price data")}
              >
                Price data · {coverage} modeled cards priced
              </button>
            </section>
            {page === "simulate" ? <Batch {...exp} /> : <Chase {...exp} />}
          </div>
          <Score
            history={history}
            model={m}
            reset={() => show("Reset session?")}
          />
        </>
      )}

      {dialog === "Settings" && (
        <Modal title="Settings" fictional={box.demo} close={closeSettings}>
          <div className="settingsPanel">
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
            {!costs && <p role="alert">Enter a valid price.</p>}
            <div className="settingsLinks">
              <button
                type="button"
                className="outline full"
                onClick={() => show("Costs & fees")}
              >
                Costs &amp; fees
              </button>
              <button
                type="button"
                className="outline full"
                onClick={() => show("Price data")}
              >
                Price data · {coverage} modeled
              </button>
              <button
                type="button"
                className="outline full"
                aria-label="Session history"
                onClick={() => show("Session history")}
              >
                History ({session.history.length})
              </button>
            </div>
          </div>
        </Modal>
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
              {session.history.length === MAX_HISTORY && (
                <p>
                  Only your latest {MAX_HISTORY} openings are kept. Session
                  totals cover these.
                </p>
              )}
              {history.map((o, i) => (
                <div key={i} className="historyRow">
                  <div>
                    <b>
                      {o.unit === "box" ? "Hobby Box" : "Single Pack"} · Seed{" "}
                      {o.seed}
                    </b>
                    <small>
                      {plural(o.result.count, "card")} · Spent {usd(o.result.spend)} ·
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
              Reset session
            </button>
          </div>
        </Modal>
      )}
      {dialog === "Share rip" && latest && (
        <ShareRipModal opening={latest} close={close} />
      )}
      {dialog === "Share summary" && (
        <Modal title="Share summary" fictional={box.demo} close={close}>
          <Share summary={summary} />
        </Modal>
      )}
    </main>
  );
}
