# Riponomics · Real checklist update

**2026 Topps Series 1 Baseball · US Hobby** is the default. Choose Pack or Box, enter a cost and tap Rip. Open a card again from the results, run a pull-frequency experiment or search Chase for a name or number. Select the separate fictional demo to explore a fully priced model.

Download the standalone HTML or run `npm ci && npm run dev` in the project directory and open http://127.0.0.1:3100. No deployment or paid API is required.

## Evidence and limits

The [manufacturer listing](https://www.topps.com/products/2026-topps-baseball-series-1-hobby-box) confirms SKU FGC006544-DB, 20 regular packs of 12 cards and an autograph or relic per box. All 350 base numbers and their listed subjects were checked against the previous checklist transcription. The [source manifest](data/sources.json) records 30 selected Hobby ratios and checklist references. The model covers 5,252 named variants including assumed eligibility for the 11 base parallels.

Individual pull probabilities, slot layout, base uniqueness and equal player weights are estimates. The 9 selected hit groups cover 73.27% of the guaranteed position under the per-pack interpretation. Other guaranteed hits remain unallocated. The Silver Pack is excluded. Topps has no supplied resale prices or full financial projections. Exact-variant raw prices can be imported manually for individual pulls. Jumbo and retail are outside this model.

The most useful next source is a manufacturer collation sheet confirming reported Silver Pack quantities, replacements, eligible players and guaranteed hit allocation. An authorized variant-level price source is also needed before estimating complete resale returns. No marketplace scraping, ad scripts or tracking were added.

## Verification

- All 13 tests passed, as did source validation, lint, type checking and the optimized Next.js production build.
- Seed 100 produced 3,377 boxes with Gold and 8,513 with Rainbow Foil in 10,000 Hobby trials. All 30 group rates were within five binomial standard deviations of the box probabilities implied by the model. Separate tests covered exact counts, one hit per box, no repeated ordinary base number, replay and unknown prices. These checks establish internal consistency only.
- Headless Chromium 156.0.8078.79 on Debian 13 with Node 24.22.3, Next.js 16.5.3 and a two-CPU quota completed the production 10,000-box Hobby run in 844 ms from automated click to visible results. Performance varies by device.
- The browser suite passed for Next.js and the self-contained bundle with all external requests blocked for the bundle. It exercised mobile and desktop layouts, keyboard input, reduced motion, refresh, card inspection, player and exact-card search, Gold box odds, switching products, session isolation, batch cancellation, CSV validation and shared disclosures. Direct file URLs were blocked in managed Chromium, so file-origin storage and direct file opening remain unverified. Physical devices and screen readers were not tested.

## US Hobby research supplement

The [Topps checklist](https://cdn.shopify.com/s/files/1/0662/9749/5709/files/2026_Topps_Series_1_Baseball_Checklist_2-23.pdf?v=1772557808) lists Chrome Silver Pack base and autograph entries on pp. 28–30 and 44–46. [PYT](https://www.pytchecklists.com/2026-topps-series-1-baseball-2/) reports one pack per Hobby box and two per Jumbo. [Steel City](https://www.steelcitycollectibles.com/i/2026-topps-series-1-baseball-silver-pack) reports four cards each. No verified Silver Pack ratios or regular pack replacement sequence surfaced.

The [odds sheet](https://cdn.shopify.com/s/files/1/0662/9749/5709/files/2026_Topps_Baseball_Series_1_Odds.pdf?v=1771951813) supplies 75 more candidate rows in column 6544, pp. 10–16. See additionalHitGroups in data/sources.json for ratios and checklist mappings. Summing 20/N adds 26.93 percentage points to 73.27%, exceeding a single slot by 0.20 points. Rounding, overlap and guarantee eligibility remain unresolved. The live remainder stays 26.73%.

The [art manifest](data/artwork.json) adds alternate Webb and Carroll URLs from the [Topps guide](https://ripped.topps.com/2026-topps-series-1-baseball-collectors-guide/) based on matching production identifiers. No new subjects or usage rights. [Opening Day](https://ripped.topps.com/2026-mlb-opening-day-topps-cards/) names Fried at #130, shared with Crochet and Rodón. Solo Fried is #270. Both the disputed Fried front and Guerrero Jr. #20 finish remain excluded. See README for the zero-value CSV worksheet.

## Round 2 · Hobby odds and artwork

The [Topps Hobby box](https://www.topps.com/products/2026-topps-baseball-series-1-hobby-box) advertises one autograph or relic. Using the [odds PDF](https://cdn.shopify.com/s/files/1/0662/9749/5709/files/2026_Topps_Baseball_Series_1_Odds.pdf?v=1771951813) column 6544 and assuming per-pack units, the 9 modeled rows contribute 0.732712881 expected occurrences and 75 research rows add 0.269296448. Across 14 families that gives 1.002009329 per box. This sum counts row occurrences and cannot establish a probability of multiple hits.

If Topps rounded reciprocal rates to the nearest integer, summing 20/(N ± 0.5) bounds the total at 0.998636345 to 1.005419336. One falls inside. Neither rounding policy nor overlap, extra hits or guaranteed-slot assignments are confirmed. The [manifest](data/sources.json) records family totals without changing the 30 rates, 5,252 cards or disabled financial projections.

The disabled Silver Pack template uses the secondary counts above. The checklist confirms eligibility. Round 3 still needs a SilverChrome pool, weights and verified replacement rules.

[Topps Ripped rookie gallery](https://ripped.topps.com/2026-2026-topps-series-1-baseball-rookies/) fronts for Jac Caglianone (#138), Jacob Misiorowski (#10), Colson Montgomery (#157), Samuel Basallo (#104), and Jonah Tong (#4) were downloaded via archived snapshots, visually verified as portrait (731x1024) standard Base rookie fronts matching both local checklists, copied to `.private-art/` and `public/card-art/`, and registered in `data/artwork.json`. That expands coverage to 19 card sample records (17 distinct card files with matching private copies), including 9 of 350 Base fronts. Max Fried #270 and Vladimir Guerrero Jr. #20 remain excluded.
