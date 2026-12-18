"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { AdSlot, Badge } from "../../Common";
import { BoxSelect, readChoice, saveChoice } from "../../BoxSelector";
import { catalog, defaultBox, demoBox, provenanceLabels } from "../../boxes";
import { plural } from "../../stats";
import { baseSubset } from "../../boxes/ratedPool";
export default function Guide() {
  const [box, select] = useState(defaultBox);
  const [query, set] = useState("");
  // Follow the box picked in the simulator. The demo has its own section below.
  useEffect(() => {
    const saved = readChoice();
    if (!saved.demo) queueMicrotask(() => select(saved));
  }, []);
  const { notes } = box,
    { rates, guarantees = [], provenance } = box.odds;
  const base = box.knownCards.filter((c) => c.parallel === "Base");
  const search = query.toLowerCase().trim().replace(/^#/, "");
  const entries = base.filter((c) =>
    [c.number, c.player, c.team, c.subset]
      .join(" ")
      .toLowerCase()
      .includes(search),
  );
  return (
    <main className="width guide">
      <Link href="/#rip">
        <ArrowLeft />
        Back to simulator
      </Link>
      <h1>How it works</h1>
      <section className="panel" id="box">
        {catalog.boxes.length > 1 && (
          <BoxSelect
            catalog={catalog}
            box={box}
            demos={false}
            choose={(id) => {
              const next = catalog.get(id);
              saveChoice(next);
              select(next);
              set("");
            }}
          />
        )}
        <h2>{box.setName}</h2>
        <b>
          Estimated pulls · {[box.region, box.format].filter(Boolean).join(" ")}{" "}
          · {box.model.sku}
        </b>
        <p>
          Source review {box.reviewed} · {box.version}. Each link below points
          to the evidence used. No {box.shortFormat} odds apply to other
          formats.
        </p>
        <h3>What’s in the simulator?</h3>
        {notes.guide.map((text) => (
          <p key={text}>{text}</p>
        ))}
        <p>
          Purchase prices start from a dated retail price. Enter your own cost.
          No sold card prices are supplied. Imported prices apply only to
          matching pulls. Complete product ROI and break-even projections remain
          unavailable.
        </p>
        {provenance && <p>Odds basis: {provenanceLabels[provenance]}.</p>}
        {!!guarantees.length && (
          <details open>
            <summary>Advertised box contents</summary>
            {guarantees.map((g) => (
              <div className="item" key={g.slot}>
                <div>
                  <b>{g.slot}</b>
                  <p>Mean per regular pack {g.meanPerPack}</p>
                </div>
                <b>
                  {g.count} per box{g.basis === "average" && " on average"}
                </b>
              </div>
            ))}
          </details>
        )}
        {!!rates.length && (
          <details>
            <summary>
              Published {box.shortFormat} ratios ·{" "}
              {plural(rates.length, "group")}
            </summary>
            {rates.map((r) => (
              <div className="item" key={r.name}>
                <div>
                  <b>{r.name}</b>
                  <p>
                    {[
                      r.group,
                      r.oddsPage && "Odds p. " + r.oddsPage,
                      r.checklistPage &&
                        "Checklist starts p. " + r.checklistPage,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <b>1:{r.denominator.toLocaleString("en-US")}</b>
              </div>
            ))}
          </details>
        )}
        <h3>Sources</h3>
        {box.sources.map((s) => (
          <article key={s.id}>
            <a href={s.url}>
              {[s.title, s.location].filter(Boolean).join(" · ")}
            </a>
            <p>
              {s.fact.replace(/\.?$/, ".")}
              {s.denominator && " Basis: " + s.denominator + "."}
            </p>
          </article>
        ))}
        {notes.derived && (
          <>
            <h3>Derived count</h3>
            <p>{notes.derived}</p>
          </>
        )}
        {notes.openQuestions && (
          <>
            <h3>Open questions</h3>
            <p>{notes.openQuestions}</p>
          </>
        )}
        {!box.genericCards && (
          <>
            <h3>
              Base checklist · {entries.length} of {base.length}
            </h3>
            <p>
              Card numbers and subjects from the published checklist. Multiple
              names can appear on one card. No artwork or resale prices
              included.
            </p>
            <label>
              Search by number or name
              <span className="field">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => set(e.target.value)}
                />
              </span>
            </label>
            <div className="checklist" tabIndex={0}>
              {entries.map((c) => (
                <div className="item" key={c.id}>
                  <b>#{c.number}</b>{" "}
                  <div>
                    {c.player}
                    <p>
                      {c.team}
                      {c.subset !== baseSubset && " · " + c.subset}
                    </p>
                  </div>
                </div>
              ))}
              {!entries.length && "No matches"}
            </div>
          </>
        )}
      </section>
      <section className="panel">
        <Badge />
        <h2>
          {demoBox.setName} · {demoBox.format}
        </h2>
        <p>
          Every opening is simulated. The fictional checklist, pack design, odds
          and prices are original examples for exploring risk. They cannot
          predict Topps pulls or resale values.
        </p>
        <h3>What’s in a pack?</h3>
        <p>
          Each of six packs has seven base slots and one foil slot. One
          uniformly chosen pack has an autograph instead of its foil. The five
          remaining foil slots each give Silver (80%), Gold (18%) or Ruby (2%).
          A Ruby is possible, never promised. A separate bonus pack adds two
          Spotlight cards for 50 total. Loose packs sample a random regular
          position.
        </p>
        <p>
          All 24 fictional players are equally eligible for each finish by
          design. Draws use replacement, so duplicates count. The seeded
          generator uses identical rules for every opening. History stores the
          seed, model v{demoBox.version}, costs and price snapshot locally.
          Reset removes history. Batch runs are separate.
        </p>
        <h3>What could I recover?</h3>
        <p>
          Gross value includes all known raw prices, even kept cards. Net
          subtracts the percentage fee, outbound shipping and supplies from each
          individual sale. Cards below the minimum are kept for zero or sold for
          your flat bulk net per card. Very small sales can lose money. The
          model assumes immediate sales at the entered prices.
        </p>
        <p>
          Cost equals the pack or box price plus tax and inbound shipping once.
          Profit is net less cost. ROI divides profit by cost and is unavailable
          at zero cost. USD calculations use integer cents, rounding each fee to
          the nearest cent, half up.
        </p>
        <p>
          The original price file is dated December 18, 2026. Prices have no
          underlying sales. Import authorized raw USD data under Price data.
          Dates are UTC. Prices older than 90 days are stale, fewer than three
          sales are thin. Missing values are unknown. Partial net assumes
          unpriced cards are kept and excludes potential additional proceeds.
          Incomplete snapshots disable batch break-even estimates.
        </p>
        <h3>Reading the numbers</h3>
        <p>
          Each histogram shows simulated net proceeds with a red cost line.
          Break-even counts trials where net covers cost. We use nearest-rank
          percentiles and the midpoint median. The mean has a
          normal-approximation interval and break-even uses a Wilson interval.
          These measure sampling variation only. Rare cards may be missed or
          pull the mean up. A sample with no hits does not prove impossibility.
        </p>
        <p>
          Exact chase odds use one minus the product of miss probabilities
          across the fixed box slots after replacement. Moving the autograph
          does not change those slots as a group. For n independent boxes with
          hit probability p each, the chance is 1 − (1 − p)ⁿ. Average spend to
          first hit is box cost ÷ p, ignoring resale. No spend guarantees a hit
          when p &lt; 1.
        </p>
      </section>
      <AdSlot />
    </main>
  );
}
