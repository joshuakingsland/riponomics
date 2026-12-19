# Riponomics

The default product is **2026 Topps Series 1 Baseball · US Hobby**. Real names, teams, numbers and selected Hobby rates come from the manufacturer's documents. The opening is a partial estimate. Fourteen more boxes across baseball, football, basketball and hockey use modeled checklists, advertised contents and selected rates. See [sources for the original ten datasets](docs/dacardworld-top10-sources.md). This local prototype offers no purchases, wagering, prizes or payouts.

## Run it

For a quick trial, save `dist/Riponomics.html` and open it in a modern desktop browser that allows local JavaScript, workers and storage. Everything needed for the simulation is bundled. Only the external source links require a connection. Some browsers restrict local files, storage or clipboard access. For reliable persistence use the local server.

With Node 22.13+ or 24 and npm, open a terminal in the folder containing package.json.

```sh
npm ci
npm run dev
```

Visit http://127.0.0.1:3100. Development and production bind to loopback. Run one server at a time. No account, keys or paid services are needed. Set NEXT_TELEMETRY_DISABLED=1 to opt out of the Next.js tool's own telemetry. The app has no analytics, ad scripts, affiliate links or trackers.

| Command | Purpose |
| --- | --- |
| npm run validate | Check every registered box: structure, odds, pack layout, sources, prices, artwork and checklist numbering |
| npm run lint | ESLint with Next.js and TypeScript rules |
| npm run typecheck | TypeScript without emitting JavaScript |
| npm test | Seeded engine, pricing, statistics and persistence tests |
| npm run build | Optimized production Next.js build |
| npm start | Serve the production build locally |
| npm run test:browser | Playwright acceptance tests against the running production server |
| npm run offline | Rebuild dist/Riponomics.html with embedded CSS, fonts, data, scripts and worker |
| STANDALONE=1 npm run test:browser | Exercise that HTML via an isolated document response, blocking other requests |

Browser checks use /usr/bin/chromium when available. Alternatively set CHROMIUM_PATH to your browser executable or install the matching browser with `npx playwright install chromium`. Set CAPTURE to an existing folder to record screenshots.

## Try it in a minute

1. Choose Pack or Box. The Topps box price starts at a dated retail listing and the pack price at an even share of it. Enter your own price and adjust **Costs & fees** if needed. Tap **Rip pack** or **Rip box**. Step through the cards, skip packs or reveal all. Select a highlighted pull or a name in the full list to see that card again. An opening enters your session once.
2. In **Chase**, look for Shohei Ohtani, Aaron Judge or another subject. Choose an exact card or a group to narrow the target. Try searching for #200 Shohei in Exact card. Enter an all-in box and single price to compare spending. Shared text includes the model assumptions, inputs and version.
3. Run **Simulate** for 1,000 or 10,000 independent Hobby boxes. Each rate counts boxes with at least one pull from the named group. Canceling or completing a run leaves your session unchanged.
4. Read **How it works** for the 30 published group ratios, the searchable base checklist, model assumptions and links to the official sources. For a fully priced synthetic experiment, choose Pennant League under **Choose a box**. Sessions, costs and CSV snapshots are stored separately by SKU and version.

## Topps Hobby model v0.2.0

The [source manifest](data/sources.json) records US SKU FGC006544-DB, direct manufacturer URLs, access date, checklist sections and the Hobby column 6544. The listing specifies 20 packs of 12 cards and one autograph or relic per box. The [checklist data](data/hobby-checklist.json) contains the 350 base subjects by number and selected insert, autograph and relic sections. Teams reflect the checklist, including historical teams and the manufacturer's short forms. Shared cards retain multiple named subjects. We have 5,252 modeled named variants, including assumed parallel eligibility. This count is not a manufacturer checklist total.

- Each regular pack has ten fixed base positions and one mutually exclusive feature position. The feature is one of 11 modeled base parallels, 10 insert sets or another standard base card. The last position is base except in one uniformly selected pack containing the guaranteed hit. A loose pack samples a random regular pack position from a fresh box.
- Published 1 in N ratios are interpreted as per pack. A selected parallel or insert gets 1/N in the feature position. Each of nine covered autograph or relic groups gets 20/N in the box hit position. This gives those groups 73.27% of that position. The remainder displays an unresolved autograph or relic without assigning a player, card or price. Silver Packs and unmodeled inserts are excluded. Omitted inserts may inflate plain base estimates.
- The slot structure and equal player weights are assumptions. Each checklist number within its group is equally likely because no per-subject print weights are available. All 350 base numbers are assumed eligible for each included base parallel. Ordinary base cards are drawn without replacement inside a box. Other draws can repeat. The published group rate never establishes the chance of a specific player.
- Chase estimates track the probability of missing a target by the number of base cards already drawn. This accounts for the guaranteed replacement and the changing base pool. Eligible player targets count each named appearance, including shared cards. The estimate covers modeled groups only. Across n independent boxes probability is 1 − (1 − p)ⁿ. Expected spend is cost ÷ p, ignoring resale. Sampled group shares have a worst-case approximate 95% margin of 0.98/√n per row. Rare outcomes can be absent from a sample.
- An authorized price CSV can be imported for known variants via **Price data**. Download the active product's template, fill the needed rows and remove empty rows. Rip and Simulate estimate gross value, net proceeds, profit or loss and ROI for modeled pulls using dated SportsCardsPro direct comps and modeled estimates where direct comps are missing. Imported prices apply only to matching cards.

## Separate fictional demo

Pennant League Baseball, PL26-H6 v1.0.0, is an invented US-dollar example. Its players, teams, cards, format, price snapshot and probabilities have no connection to any real product. The default $5 pack and $30 box are editable examples. Pack and box costs are independent. The box settings carry into simulations and chases.

* Build six packs of eight cards. Each has seven base slots. One uniformly selected pack replaces its last foil position with an autograph. The other five foil slots each draw one of Silver 80%, Gold 18% or Ruby 2%. The two-card bonus pack draws only Spotlight. A loose pack samples a random regular position from a fresh box. There is no finite inventory or implication that consecutive loose packs came from the same box.
* Each finish has 24 equally eligible players by construction. Draws use replacement. Duplicates count in values and coverage. A variant's serial metadata never sets its probability. The demo has no serial numbering. Its one autograph is guaranteed, while the expected Ruby count of 0.1 per box is an average.
* All prices and calculations use integer cents, with each percentage fee rounded half up. Purchase tax and inbound shipping are fixed dollar inputs once per purchase. Gross sums all known raw prices. Cards priced at least $2 sell individually by default with a 12% fee, $0.75 shipping and $0.25 supplies each. Smaller cards are kept for $0 or assigned the entered bulk net per card after all costs. A sale can lose money. This assumes immediate sales at entered values and ignores negotiation, unsold inventory, grading and income tax.
* Net equals realizable proceeds less fees and fulfillment. Profit equals net less the total cost. ROI divides profit by total cost, and is absent at zero cost. Unpriced cards are kept. Partial net is a lower bound when the owner can decline additional sales. Missing prices suppress affected opening and session profit. Incomplete catalog prices disable batch break-even even if no unpriced card happened to appear in a particular run.
* Break-even includes exact ties. The engine orders net proceeds and uses nearest-rank percentiles, midpoint median and arithmetic mean, rounded to cents. The chart uses 24 equal-width bins. A 95% Wilson interval covers break-even sampling uncertainty. The normal mean interval uses the sample standard error conservatively rounded up to cents. Alerts appear if the top 1% contributes over 20% of positive total net or fewer than 20 trials are on either side of break-even. These intervals assume the model inputs are correct. They cannot resolve missing real-world evidence.
* For a target, each slot's hit probability is the weighted share of eligible matches. After the guaranteed replacement the multiset of slots is fixed, irrespective of the autograph's position. One minus the product of miss probabilities yields exact box probability p. Across n independent identical boxes the probability is 1 − (1 − p)ⁿ. Expected spend is total box cost divided by p, ignoring resale and rounded to cents. It is undefined at p = 0. A simulation without hits cannot establish p = 0.

## Data and engineering

- `data/sources.json` records the US SKU, evidence locations, direct URLs, denominators, gaps and research version. `data/topps-base.json` contains factual base numbers and subjects transcribed from the official checklist. Multiple subjects can share a card number. The validation command cross-checks numbering. The Hobby engine reads subjects and teams from data/hobby-checklist.json. `data/artwork.json` lists the Topps reference card images.
- `data/pennant.json` holds the demo card catalog, set, SKU, version, pack template, bonus packs, slot weights and guaranteed replacement. The source applies to the entire SKU. `src/boxes/types.ts` validates references and weights before use. `src/engine.ts` accepts a validated model and an injected random stream. Each product is one file in `src/boxes/`, registered in `src/boxes/index.ts`. See [docs/adding-a-box.md](docs/adding-a-box.md). The catalog holds the partial Series 1 Hobby model, fourteen boxes built from the verified datasets in `data/boxes/` and the separate demo. Optional `bonusPacks` entries (id, name, packsPerBox, cardsPerPack, slots, rules, includedInBox) add separate packs such as Silver Packs to each box. Optional `rules` draw from a slot with a given probability per pack. `replace-base` takes a plain base position and keeps the pack size, while `dedicated` adds a card when it triggers. The Series 2 and Update Jumbo boxes open Silver Packs this way. The Series 1 Silver Pack stays unmodeled because its configuration is unresolved. The other rules cover homogeneous packs, one kind of guaranteed replacement and optional sampling of ordinary base cards without replacement. Add and test new rules for other collation structures before enabling them. Never copy rates across formats.
- `src/session.ts` stores each distinct set of costs and prices once, plus model version, timestamp, 32-bit seed and reveal progress. Prices are saved as edits to the box's current defaults (`src/priceDiff.ts`), so unedited cards in old openings follow later default-price updates. Each box keeps its latest 150 openings. `src/storage.ts` writes and migrates the saved data. Replay uses Mulberry32 and the original ordered catalog. For programmatic replay call opener(model, prices, costs, seed) with the original inputs and then call the returned function with the original unit. For batches use hobbyBatch for Topps or runBatch for the demo with the saved seed, costs, prices and n. The summary's price hash identifies a snapshot, so retain any custom CSV. Experiments are ephemeral. Browser storage is local, version-specific and quota limited. Use one tab at a time. Clearing site data removes history.
- `src/pricing.ts` validates CSV with Papa Parse. Open **Price data** below the scoreboard to download the template or import a replacement snapshot under 3 MB. Use the exact header order below and one unique variant ID per row. Delete unknown rows. An explicit 0 is a known zero. Only raw USD is supported. Graded rows are rejected. Use ISO dates through the current UTC date, a source, integer sample count, provenance and a nonnegative price with up to two decimals. Sales older than 90 days or samples below three are flagged. Demo prices dated 2026-12-18 are invented, with zero sales.
- `src/stats.ts` and `src/batch.worker.ts` handle experiments. The worker reports progress in 2% steps. Cancel terminates the worker. The pack, the fallback cards in `src/Artwork.tsx` and `public/ballpark.svg` are original graphics. `src/artworkLookup.ts` picks a card's own image from `public/card-art/`, or the player's base image with a variant border and a Simulated mark. Cards without either, or whose image fails to load, use the original graphic. The standalone HTML does not embed these images. After adding a sample to `data/artwork.json`, copy its file from `.private-art/` to `public/card-art/`. Inter, Barlow Condensed, Roboto Mono and Lobster are locally bundled via Fontsource. The standalone bundle includes license notices.

```csv
id,condition,currency,date,source,samples,provenance,price
PL26-01-Base,raw,USD,2026-12-18,Demo,0,Invented,0.70
```

## Release limits

The brand is a working name. Domain, trademark, real card image rights and sold-price licenses remain unverified. The Topps images in `public/card-art/` are for private review and would be served publicly by any deployment, so remove them or obtain permission first. Use only manually supplied price data you have permission to use. No marketplaces were scraped. Ad slots after results and at the end of the guide collapse when empty. No deployment, ad network, payment integration, affiliate program or external account changes were made. Traffic and revenue are unknown.

See [PROGRESS.md](PROGRESS.md) for checks, performance and the most important missing manufacturer evidence.

### Topps price worksheet

[Download the CSV template](public/topps-prices-template.csv). All 11 rows are placeholders. Importing unchanged records zero-dollar quotes. Delete unused rows and replace the date, source, sample count, provenance and price with your own evidence. Keep the header and at least one unique catalog ID. Use raw USD, YYYY-MM-DD through today, nonblank source and provenance, 1–8 digits for samples and 0–999999.99 with at most two decimal places for price. Quotes over 90 days old or with fewer than three samples are flagged.

Match year, number, finish, autograph and serial tier. Exclude graded copies and lots. [eBay Product Research](https://www.ebay.com/help/selling/selling-tools/terapeak?id=4853) can show accepted offers. [SportsCardsPro](https://www.sportscardspro.com/api-documentation) offers a paid token-based API. Keep guide values separate from individual sales and confirm licensing before reuse. No feed or scraping is enabled.
