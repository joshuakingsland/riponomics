# Riponomics · Real checklist update

**2026 Topps Series 1 Baseball · US Hobby** is the default. Choose Pack or Box, enter a cost and tap Rip. Open a card again from the results, run a pull-frequency experiment or search Chase for a name or number. Select the separate fictional demo to explore a fully priced model.

Download the standalone HTML or run `npm ci && npm run dev` in the project directory and open http://127.0.0.1:3100. No deployment or paid API is required.

## Evidence and limits

The [manufacturer listing](https://www.topps.com/products/2026-topps-baseball-series-1-hobby-box) confirms SKU FGC006544-DB, 20 regular packs of 12 cards and an autograph or relic per box. All 350 base numbers and their listed subjects were checked against the previous checklist transcription. The [source manifest](data/sources.json) records 30 selected Hobby ratios and checklist references. The model covers 5,252 named variants including assumed eligibility for the 11 base parallels.

Individual pull probabilities, slot layout, base uniqueness and equal player weights are estimates. The 9 selected hit groups cover 73.27% of the guaranteed position under the per-pack interpretation. Other guaranteed hits remain unidentified. The Silver Pack is excluded. Topps has no supplied resale prices or full financial projections. Exact-variant raw prices can be imported manually for individual pulls. Jumbo and retail are outside this model.

The most useful next source is a manufacturer collation sheet giving the Silver Pack count and size, replacements, eligible players and guaranteed hit allocation. An authorized variant-level price source is also needed before estimating complete resale returns. No marketplace scraping, ad scripts or tracking were added.

## Verification

- All 13 tests passed, as did source validation, lint, type checking and the optimized Next.js production build.
- Seed 100 produced 3,377 boxes with Gold and 8,513 with Rainbow Foil in 10,000 Hobby trials. All 30 group rates were within five binomial standard deviations of the box probabilities implied by the model. Separate tests covered exact counts, one hit per box, no repeated ordinary base number, replay and unknown prices. These checks establish internal consistency only.
- Headless Chromium 156.0.8078.79 on Debian 13 with Node 24.22.3, Next.js 16.5.3 and a two-CPU quota completed the production 10,000-box Hobby run in 844 ms from automated click to visible results. Performance varies by device.
- The browser suite passed for Next.js and the self-contained bundle with all external requests blocked for the bundle. It exercised mobile and desktop layouts, keyboard input, reduced motion, refresh, card inspection, player and exact-card search, Gold box odds, switching products, session isolation, batch cancellation, CSV validation and shared disclosures. Direct file URLs were blocked in managed Chromium, so file-origin storage and direct file opening remain unverified. Physical devices and screen readers were not tested.
