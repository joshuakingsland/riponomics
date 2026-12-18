"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { AdSlot, Badge } from "../../Common";
import { real, product } from "../../model";
import sets from "../../../data/hobby-checklist.json";
const list = sets["BASE SET"];
export default function Guide() {
  const [query, set] = useState("");
  const entries = Object.entries(list).filter((row) =>
    row
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase().trim().replace(/^#/, "")),
  );
  return (
    <main className="width guide">
      <Link href="/#rip">
        <ArrowLeft />
        Back to simulator
      </Link>
      <h1>How it works</h1>
      <section className="panel" id="topps">
        <h2>{real.name}</h2>
        <b>
          Estimated pulls · {real.region} {real.format} · {real.sku}
        </b>
        <p>
          Source review {real.accessed} · {real.version}. Each link below points
          to manufacturer information. No Hobby odds apply to other formats.
        </p>
        <h3>What’s in the simulator?</h3>
        <p>
          Each modeled box has 20 regular packs of 12. The base set, player
          names, teams and card numbers come from the Topps checklist. We use
          the Hobby column for 30 selected groups, interpreting each ratio as a
          per-pack rate. The pack layout and individual player probabilities are
          estimates. The artwork is original.
        </p>
        <p>
          Ten slots always draw standard base cards. One slot draws either a
          parallel, an insert or another base card. The last slot normally draws
          a base card. In one random pack it holds the guaranteed autograph or
          relic instead. A loose pack samples a random position. The Silver Pack
          is excluded.
        </p>
        <p>
          A hit listed at 1 in N packs gets 20/N of the single box hit slot. The
          covered groups account for 73.27% of this slot. Other hits stay
          unidentified. Omitted inserts may cause the model to overstate base
          pulls.
        </p>
        <p>
          Player print weights are unavailable. We give each card number in a
          group equal weight, including all 350 base numbers for each modeled
          base parallel. Plain base numbers cannot repeat within one box in this
          model. Other draws can repeat. Player chases include named appearances
          on shared cards, across covered sets only. We calculate the chance of
          missing across the slots while tracking how many base numbers have
          been removed. Across n independent boxes the chance is 1 − (1 − p)ⁿ
          and expected spending is box cost ÷ p. Neither is guaranteed.
        </p>
        <p>
          Enter purchase prices yourself. No sold prices are supplied. Imported
          prices apply only to matching pulls. Complete product ROI and
          break-even projections remain unavailable.
        </p>
        <details>
          <summary>Published Hobby ratios · 30 groups</summary>
          {real.rates.map((r) => (
            <div className="item" key={r.name}>
              <div>
                <b>{r.name}</b>
                <p>
                  {r.group} · Odds p. {r.oddsPage} · Checklist starts p.{" "}
                  {r.checklistPage}
                </p>
              </div>
              <b>1:{r.denominator.toLocaleString("en-US")}</b>
            </div>
          ))}
        </details>
        <h3>Manufacturer sources</h3>
        {real.sources.map((s) => (
          <article key={s.id}>
            <a href={s.url}>{s.location}</a>
            <p>
              {s.fact} Basis: {s.denominator}.
            </p>
          </article>
        ))}
        <h3>Derived count</h3>
        <p>{real.derived}</p>
        <h3>Open questions</h3>
        <p>
          {real.contradictions} {real.unknown} {real.next}
        </p>
        <h3>Base checklist · {entries.length} of 350</h3>
        <p>
          Card numbers and subjects from the official checklist. Multiple names
          can appear on one card. No artwork or resale prices included.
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
          {entries.map(([id, [name, team, detail]]) => (
            <div className="item" key={id}>
              <b>#{id}</b>{" "}
              <div>
                {name}
                <p>
                  {team}
                  {detail && " · " + detail}
                </p>
              </div>
            </div>
          ))}
          {!entries.length && "No matches"}
        </div>
      </section>
      <section className="panel">
        <Badge />
        <h2>{product.name} · Hobby Box</h2>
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
          seed, model v{product.version}, costs and price snapshot locally.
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
