import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { bonusPerBox, cardTitle, type Box, type Card } from "./boxes";
import {
  type Costs,
  type Prices,
  total,
  cents,
  priceSourceLabel,
} from "./pricing";
import {
  bonusText,
  type Summary,
  type HobbySummary,
  type BonusStats,
  type Job,
} from "./stats";
import { Select, Money, usd, pct, seed } from "./Common";
import {
  cardGroupLabel,
  cardTypeLabel,
  cardTypeWithRun,
  printRun,
} from "./cardType";
import { BonusBreakdown, describe, isPlainBase, snapshot } from "./Results";
import { makeWorker } from "./makeWorker";
import { engine, chase } from "./engine";

type Inputs = {
  box: Box;
  costs: Costs | null;
  prices: Prices;
  share: (text: string) => void;
};
const bonusLine = (bonus: BonusStats, box: Box) =>
  bonus.packs ? "\nAll boxes: " + bonusText(bonus, box) : "";
export function Batch({ costs, prices, share, box }: Inputs) {
  const { model } = box;
  const worker = useRef<Worker | null>(null);
  const [done, setDone] = useState(0);
  const [warning, warn] = useState("");
  const [job, setJob] = useState<Job | null>(null);
  const [result, setResult] = useState<Summary | null>(null);
  const [pulls, setPulls] = useState<HobbySummary | null>(null);
  const running = !!job && !result && !pulls;
  useEffect(() => () => worker.current?.terminate(), []);
  function cancel() {
    worker.current?.terminate();
    worker.current = null;
    setJob(null);
    setPulls(null);
    setResult(null);
    setDone(0);
  }
  function run(n: Job["n"]) {
    if (!costs || worker.current) return;
    const task = { costs, prices, n, seed: seed(), sku: model.sku };
    warn("");
    setJob(task);
    setPulls(null);
    setResult(null);
    setDone(0);
    const w = makeWorker();
    worker.current = w;
    w.onmessage = (e) => {
      if (worker.current !== w) return;
      if (e.data.summary || e.data.hobby) {
        if (e.data.hobby) setPulls(e.data.hobby);
        else setResult(e.data.summary);
        w.terminate();
        worker.current = null;
      } else setDone(e.data.done);
    };
    w.onerror = () => {
      cancel();
      warn("Simulation stopped. Please try again.");
    };
    w.postMessage(task);
  }
  const r = result,
    cost = job ? total(job.costs) : 0;
  const metrics = r
    ? [
        ["Median", usd(r.median)],
        ["Mean", usd(r.mean)],
        ["10th percentile", usd(r.p10)],
        ["90th percentile", usd(r.p90)],
        ["Break-even", r.rate ? pct(r.rate.p) : "Unavailable"],
      ]
    : [];
  const uncertainty = r
    ? "Mean ± " +
      usd(Math.ceil(1.96 * r.se)) +
      " (approx. 95% CI)" +
      (r.rate
        ? " · Break-even 95% interval " +
          pct(r.rate.lo) +
          " – " +
          pct(r.rate.hi)
        : "")
    : "";
  return (
    <section className="panel experiment">
      <h2>Box simulations</h2>
      <p>
        {!box.demo
          ? "Estimate gross value, net proceeds, profit or loss and break-even across many boxes, and how many contain each parallel, insert or hit. Your session stays unchanged."
          : "Test net proceeds across independent boxes without changing your session."}
      </p>
      {running ? (
        <>
          <progress aria-label="Boxes simulated" max={job.n} value={done} />
          <div className="line">
            <span>
              {done} / {job.n} boxes
            </span>
            <button className="outline" onClick={cancel}>
              Cancel
            </button>
          </div>
        </>
      ) : (
        <div className="actions">
          {([1000, 10000] as const).map((n) => (
            <button
              key={n}
              disabled={!costs}
              onClick={() => run(n)}
              className="primary"
            >
              Simulate {n.toLocaleString("en-US")} boxes
            </button>
          ))}
        </div>
      )}
      {warning && <p role="alert">{warning}</p>}
      {job && pulls && JSON.stringify(costs) !== JSON.stringify(job.costs) && (
        <p className="warning">
          Purchase inputs changed. The summary retains the cost used for this
          run.
        </p>
      )}
      {job && pulls && (
        <HobbyResults box={box} job={job} pulls={pulls} share={share} />
      )}
      {job && r && (
        <>
          <div className="line">
            <h3>
              {r.n.toLocaleString("en-US")} boxes · {usd(cost)} each
            </h3>
            <button
              className="link"
              onClick={() =>
                share(
                  describe(
                    "Box simulation",
                    job.costs,
                    snapshot(job.prices),
                    model,
                  ) +
                    "\n" +
                    r.n +
                    " trials • seed " +
                    job.seed +
                    " • cost " +
                    usd(cost) +
                    "\n" +
                    (r.rate ? "Net proceeds" : "Partial net only") +
                    " • " +
                    metrics.map(([k, v]) => k + " " + v).join(" • ") +
                    "\n" +
                    uncertainty +
                    bonusLine(r.bonus, box),
                )
              }
            >
              Share
            </button>
          </div>
          {(prices !== job.prices ||
            JSON.stringify(costs) !== JSON.stringify(job.costs)) && (
            <p className="warning">
              Inputs changed. Run again for updated results.
            </p>
          )}
          {!r.rate && (
            <p className="warning">
              Partial net only. Unpriced cards are kept. Break-even and full
              profit estimates are unavailable.
            </p>
          )}
          <div className="metrics">
            {metrics.map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <BonusBreakdown box={box} stats={r.bonus} perBox />
          <h3>Net proceeds per box</h3>
          <div
            className="chart"
            role="img"
            aria-label={
              "Histogram of net proceeds. Red marker at cost " + usd(cost)
            }
          >
            {r.bins.map((value, i) => (
              <span
                key={i}
                title={value + (value === 1 ? " box" : " boxes")}
                style={{ height: (100 * value) / Math.max(...r.bins) + "%" }}
              />
            ))}
            <i
              style={{ left: ((cost - r.min) * 100) / (r.max - r.min) + "%" }}
            />
          </div>
          <div className="line axis">
            <span>{usd(r.min)}</span>
            <b>Cost {usd(cost)}</b>
            <span>{usd(r.max)}</span>
          </div>
          <p>
            Seed {job.seed} · {uncertainty}
          </p>
          <p>
            {r.skew ? "Rare hits dominate the mean. " : ""}
            {r.sparse
              ? "Too few outcomes on one side of break-even to estimate that tail reliably. "
              : ""}
            A missing outcome in a sample can still happen.
          </p>
        </>
      )}
    </section>
  );
}
function HobbyResults({
  box,
  job,
  pulls: { counts, bonus },
  share,
}: {
  box: Box;
  job: Job;
  pulls: HobbySummary;
  share: Inputs["share"];
}) {
  const { model } = box;
  const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const n = job.n;
  const error = pct(0.98 / Math.sqrt(n));
  return (
    <section className="pullRates">
      <div className="line">
        <h3>
          {n.toLocaleString("en-US")} boxes · {usd(total(job.costs))} each
        </h3>
        <button
          className="link"
          onClick={() =>
            share(
              describe(
                "Box simulation",
                job.costs,
                snapshot(job.prices),
                model,
              ) +
                "\n" +
                n +
                " boxes • seed " +
                job.seed +
                " • Share of boxes with ≥1 pull (approx. 95% sampling margin up to " +
                error +
                " points, rare pulls uncertain)\n" +
                rows
                  .map(
                    ([name, k]) => cardGroupLabel(box, name) + " " + pct(k / n),
                  )
                  .join(" • ") +
                bonusLine(bonus, box),
            )
          }
        >
          Share
        </button>
      </div>
      <p>
        Boxes with at least one pull · Seed {job.seed}. Approximate 95% sampling
        margin up to ±{error} of trials per row. Fewer than 20 observations are
        marked as rare. Zero observations do not establish impossibility.
      </p>
      <BonusBreakdown box={box} stats={bonus} perBox />
      {rows.map(([name, k]) => (
        <div className="rate" key={name}>
          <div className="line">
            <b>{cardGroupLabel(box, name)}</b>
            <span>
              {k < 20 ? "Rare · " : ""}
              {k} · {pct(k / n)}
            </span>
          </div>
          <div>
            <i style={{ width: pct(k / n) }} />
          </div>
        </div>
      ))}
    </section>
  );
}
/** Chase group of a card. Plain base cards stay one group, whatever the subset. */
const chaseType = (card: Card) =>
  isPlainBase(card) ? "Base" : cardTypeLabel(card);
type Kind = "Exact card" | "Player" | "Parallel";
/** Longest odds per box for a suggested chase. */
const minChance = 1 / 1000;
/**
 * A card worth chasing to start with, or null when the box has none. The
 * featured player's easiest numbered card wins. Other boxes use the numbered or
 * signed card with the highest price of its own, not an estimated one.
 */
export function suggestedChase(
  box: Box,
  prices: Prices,
  chance: (match: (card: Card) => boolean) => number,
): Card | null {
  // Cards of one parallel are equally likely, so one lookup covers them all.
  const odds = new Map<string, number>();
  const oddsOf = (card: Card) => {
    const known = odds.get(card.parallel);
    if (known !== undefined) return known;
    const p = chance((c) => c.id === card.id);
    odds.set(card.parallel, p);
    return p;
  };
  const priced = box.knownCards.filter((c) => prices[c.id] && !isPlainBase(c));
  if (box.featuredPlayer) {
    const [easiest] = priced
      .filter((c) => c.player === box.featuredPlayer && printRun(box, c))
      .sort((a, b) => oddsOf(b) - oddsOf(a));
    if (easiest) return easiest;
  }
  return (
    priced
      .filter(
        (c) =>
          (printRun(box, c) ||
            /\bauto|\bsign/i.test(c.subset + " " + cardTypeLabel(c))) &&
          priceSourceLabel(prices[c.id]) !== "Modeled estimate",
      )
      .sort((a, b) => prices[b.id].cents - prices[a.id].cents)
      .find((c) => oddsOf(c) >= minChance) ?? null
  );
}
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const cardName = (box: Box, card: Card) =>
  cardTitle(box, card) + " · " + cardTypeWithRun(box, card);
/** Most cards listed at once. A box can have thousands of card variants. */
const maxListed = 50;
/** Searchable list of every card in the box. Shows the chosen one when closed. */
function CardPicker({
  box,
  value,
  change,
}: {
  box: Box;
  value: string;
  change: (id: string) => void;
}) {
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  // Search text while the list is open, null while it is closed.
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const open = query !== null;
  const cards = useMemo(
    () =>
      box.knownCards.map((card) => {
        const name = cardName(box, card);
        const text = normalize(name);
        return { id: card.id, name, text, words: text.split(" ") };
      }),
    [box],
  );
  const selected = cards.find((c) => c.id === value);
  const found = useMemo(() => {
    if (query === null) return [];
    const words = normalize(query).split(/\s+/).filter(Boolean);
    // Start an unfiltered list with the current target.
    if (!words.length)
      return [
        ...cards.filter((c) => c.id === value),
        ...cards.filter((c) => c.id !== value),
      ];
    const matches = cards.filter((c) => words.every((w) => c.text.includes(w)));
    // Whole words first, so "#1" lists card 1 before cards 10 and 100.
    const whole = new Set(
      matches.filter((c) => words.every((w) => c.words.includes(w))),
    );
    return [...whole, ...matches.filter((c) => !whole.has(c))];
  }, [cards, query, value]);
  const shown = found.slice(0, maxListed);

  useEffect(() => {
    if (open) list.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }, [open]);
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
    // Typing after a choice starts a new search instead of adding to the name.
    else if (document.activeElement === input.current) input.current?.select();
  }, [open, active, query]);

  function search(text: string | null) {
    setQuery(text);
    setActive(0);
  }
  function pick(id: string) {
    change(id);
    search(null);
  }
  return (
    <div className="cardPicker">
      <label>
        Target
        <span className="field">
          <input
            ref={input}
            role="combobox"
            aria-label="Target"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={
              shown[active] ? listId + "-" + active : undefined
            }
            autoComplete="off"
            spellCheck={false}
            placeholder={selected?.name}
            value={query ?? selected?.name ?? ""}
            onFocus={(e) => e.target.select()}
            onClick={() => {
              if (!open) search("");
            }}
            onBlur={() => search(null)}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                if (!open) search("");
                else if (shown.length)
                  setActive(
                    (active + (e.key === "ArrowDown" ? 1 : -1) + shown.length) %
                      shown.length,
                  );
              } else if (e.key === "Enter" && open) {
                e.preventDefault();
                if (shown[active]) pick(shown[active].id);
              } else if (e.key === "Escape" && open) {
                e.preventDefault();
                search(null);
              }
            }}
          />
          <ChevronDown />
        </span>
      </label>
      {/* Keep focus in the field while the list is clicked or scrolled. */}
      <div
        className="cardPickerList"
        hidden={!open}
        onMouseDown={(e) => e.preventDefault()}
      >
        <ul id={listId} ref={list} role="listbox" aria-label="Matching cards">
          {shown.map((c, i) => (
            <li
              key={c.id}
              id={listId + "-" + i}
              role="option"
              aria-selected={c.id === value}
              className={i === active ? "active" : ""}
              onClick={() => pick(c.id)}
            >
              {c.name}
            </li>
          ))}
        </ul>
        <p role="status">
          {!found.length
            ? "No matches. Try a player, card number or parallel."
            : found.length > shown.length
              ? "Showing " +
                shown.length +
                " of " +
                found.length.toLocaleString("en-US") +
                " matches — type to narrow"
              : found.length + (found.length === 1 ? " match" : " matches")}
        </p>
      </div>
    </div>
  );
}
export function Chase({ prices, costs, share, box }: Inputs) {
  const { model, knownCards: cards, rateIndex } = box;
  const real = !box.demo;
  const { chance } = useMemo(() => engine(model), [model]);
  // Generic cards have no players or numbers to look for, only variants.
  const generic = box.genericCards;
  const [suggested] = useState(() =>
    real && !generic ? suggestedChase(box, prices, chance) : null,
  );
  const [kind, setKind] = useState<Kind>(
    generic ? "Parallel" : real && !suggested ? "Player" : "Exact card",
  );
  const [target, choose] = useState(
    generic
      ? chaseType(cards.find((c) => c.parallel !== "Base")!)
      : real
        ? (suggested?.id ??
          box.featuredPlayer ??
          cards[0].player.split(" / ")[0])
        : cards[2].id,
  );
  const [qty, count] = useState("10");
  const [manual, price] = useState<string | null>(null);
  const [filter, search] = useState("");
  const players = [
    ...new Set(
      cards
        .filter((c) => c.subset !== "Team Card")
        .flatMap((c) => c.player.split(" / ")),
    ),
  ];
  if (real) players.sort();
  const choices = {
    Player: players,
    "Exact card": cards.map((c) => c.id),
    Parallel: [...new Set(cards.map(chaseType))],
  };
  const matches = cards.filter((c) =>
    kind === "Player"
      ? c.subset !== "Team Card" && c.player.split(" / ").includes(target)
      : kind === "Parallel"
        ? chaseType(c) === target
        : c.id === target,
  );
  const keys = new Set(matches.map((c) => c.id));
  const p = chance((c) => keys.has(c.id));
  const byId = new Map(cards.map((c) => [c.id, c]));
  const name = (id: string) => {
    if (kind === "Parallel")
      return id === "Base" ? id : cardGroupLabel(box, id);
    const c = byId.get(id);
    return c ? cardName(box, c) : id;
  };
  const exact = kind === "Exact card";
  // The card picker does its own search.
  const options = exact
    ? []
    : choices[kind].filter((id) =>
        normalize(name(id)).includes(normalize(filter.trim())),
      );
  const rate =
    kind === "Player" ? undefined : rateIndex.get(matches[0]?.parallel);
  const n = +qty;
  const valid = /^\d+$/.test(qty) && n > 0 && n <= 10000;
  const amount = chase(p, valid ? n : 1, costs ? total(costs) : 0);
  const probability = (x: number) =>
    x > 0 && x < 0.00005
      ? (100 * x).toPrecision(3) + "%"
      : x > 0.99995 && x < 1
        ? ">99.99%"
        : pct(x);
  const quotes = matches
    .map((c) => prices[c.id]?.cents)
    .filter((v) => v !== undefined);
  const value =
    manual ?? (quotes.length ? (Math.min(...quotes) / 100).toFixed(2) : "");
  let single: number | null = null;
  try {
    single = cents(value);
  } catch {}
  const expected =
    costs && (!real || total(costs) > 0) ? amount.expected : null;
  const rule =
    "At least one " +
    name(target) +
    (real
      ? " among modeled " + (bonusPerBox(model) ? "" : "regular ") + "packs ("
      : " in any regular or bonus slot (") +
    matches.length +
    " eligible " +
    (matches.length === 1 ? "variant" : "variants") +
    ").";
  return (
    <section className="panel experiment">
      <h2>Choose your chase</h2>
      <div className="pair">
        <Select
          label="Chase by"
          value={kind}
          change={(s) => {
            setKind(s as Kind);
            search("");
            choose(choices[s as Kind][0]);
            price(null);
          }}
        >
          {(generic ? ["Parallel"] : Object.keys(choices)).map((k) => (
            <option key={k} value={k}>
              {generic
                ? "Card type"
                : real && k === "Parallel"
                  ? "Parallel or insert"
                  : k}
            </option>
          ))}
        </Select>
        {real && !exact && (
          <label>
            Find {generic ? "card type" : kind.toLowerCase()}
            <span className="field">
              <input
                type="search"
                placeholder="Name"
                value={filter}
                onChange={(e) => {
                  const text = e.target.value;
                  search(text);
                  const id = choices[kind].find((id) =>
                    normalize(name(id)).includes(normalize(text.trim())),
                  );
                  if (id) {
                    choose(id);
                    price(null);
                  }
                }}
              />
            </span>
          </label>
        )}
      </div>
      {exact ? (
        <CardPicker
          box={box}
          value={target}
          change={(id) => {
            choose(id);
            price(null);
          }}
        />
      ) : (
        <div className="pair">
          <Select
            label="Target"
            value={target}
            change={(s) => {
              choose(s);
              price(null);
            }}
          >
            {(options.length ? options : [target]).map((k) => (
              <option key={k} value={k}>
                {name(k)}
              </option>
            ))}
          </Select>
        </div>
      )}
      {!exact && !options.length && (
        <p role="alert">No matches. Showing the previous target.</p>
      )}
      <p>
        {rule}{" "}
        {rate &&
          "Published " +
            box.shortFormat +
            " rate for the whole " +
            rate.name +
            " group is 1:" +
            rate.denominator.toLocaleString("en-US") +
            " per pack."}
      </p>
      <div className="pair">
        <label>
          Boxes
          <span className="field">
            <input
              inputMode="numeric"
              value={qty}
              onChange={(e) => count(e.target.value)}
            />
          </span>
        </label>
        <Money label="Single price (USD)" value={value} change={price} />
      </div>
      {!valid && <p role="alert">Enter 1 to 10,000 whole boxes.</p>}
      {single === null && value !== "" && (
        <p role="alert">Enter a valid single price.</p>
      )}
      <p>
        {real
          ? "Enter the all-in single price to compare. Any default uses your lowest matching imported price."
          : "Single defaults to the lowest known raw price among matches. Edit to include purchase costs."}
      </p>
      <div className="metrics">
        <div>
          <small>One box</small>
          <strong>{probability(p)}</strong>
        </div>
        <div>
          <small>{valid ? qty : "—"} {n === 1 ? "box" : "boxes"}</small>
          <strong>{valid ? probability(amount.probability) : "—"}</strong>
        </div>
        <div>
          <small>Expected spend to hit</small>
          <strong>{expected !== null ? usd(expected) : "—"}</strong>
        </div>
      </div>
      {real && costs && total(costs) === 0 && (
        <p>Enter a box price for the spending comparison.</p>
      )}
      {costs && valid && (!real || total(costs) > 0) && (
        <p>
          {qty} {n === 1 ? "box costs" : "boxes cost"} {usd(n * total(costs))}.{" "}
          {real
            ? "Estimated odds assume independent boxes" +
              (generic ? "" : ", equal weights within each checklist") +
              " and the modeled slots only. " +
              box.notes.excluded
            : "Exact model odds assume independent boxes."}{" "}
          Expected spend is an average, never a guarantee.
        </p>
      )}
      {expected !== null && (!real || expected > 0) && single !== null && (
        <h3>
          {expected === single
            ? "Same cost on average"
            : (expected > single ? "Buying the single" : "Chasing") +
              " costs " +
              usd(Math.abs(expected - single)) +
              " less on average."}
        </h3>
      )}
      <button
        className="outline"
        disabled={!valid || expected === null || single === null}
        onClick={() =>
          share(
            describe("Box chase", costs!, snapshot(prices), model) +
              "\n" +
              rule +
              " One box " +
              probability(p) +
              ", " +
              qty +
              (n === 1 ? " independent box " : " independent boxes ") +
              probability(amount.probability) +
              ". Expected spend " +
              usd(expected!) +
              " (no guarantee). Single " +
              usd(single!) +
              ".",
          )
        }
      >
        Share chase
      </button>
    </section>
  );
}
