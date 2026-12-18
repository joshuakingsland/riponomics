# Card values on 18 December 2026

Single-card listing floors inflated common base values across hundreds of draws. Repeated round estimates, mismatched color parallels and small pools concentrated in autographs or special cards inflated other slots. Allen & Ginter alone previously attributed about $259 to base, $81 to Silver Portrait and $119 to hits. The revised contributions are $50, $12 and $48.

## Sources and pricing rules

The ten [Dave & Adam’s snapshot](dacardworld-top10-sources.md) prices match the catalog. Series 1 retains the [Diamond Cards](https://www.diamondcardsonline.com/2026-topps-series-1-baseball-hobby-box/) $239.94 quote. These are dated asking prices. Series 1 retains its existing exact quotes and tier averages including $0.15 commons. The supplied SportsCardsPro export lacks that main set. The unidentified Other auto or relic draws remain unpriced (243 in this run).

For the other 2,578 entries, use the supplied December 18 [SportsCardsPro](https://www.sportscardspro.com/) ungraded snapshot. Match product, normalized player, number, subset and simulated parallel. Ignore incidental photo colors and graded columns. Use untagged autos and plain versions of named parallels. Prizm uses Silver for base and rookie parallels and autos, Red as a proxy for unspecified numbered cards and untagged Emergent or Fireworks inserts. A missing or blank match uses the median positive quote in that group (452 fallbacks). Samples count input price rows for the primary comparison, not underlying sales. CSV provenance identifies the input and any subsequent adjustment. The numeric JSON and provenance JSON supply the same values at runtime.

- Below $3, base commons receive $0.10 below $1, $0.15 below $1.50, $0.25 below $2 and $0.35 otherwise. Selected stars and key rookies including Ohtani, Judge, Mendoza, Dart, Flagg and McDavid retain 65% with a $0.50 minimum. Ordinary bases at $3 or higher retain their quotes.
- Below $2, halve Rainbow Foil, Silver Pack, Silver Portrait, Rainbow, Pixel Burst, Canvas, Prizm inserts, Base Prizm and plain Refractor quotes for bulk liquidity.
- Slot estimates preserve the source quote in provenance. Allen & Ginter models 20% autograph relic and 80% pooled full-size A/B and framed mini relic median ($4.25). This approximates a mixed hit without separate rip or plate draws. Series 2 keeps relic quotes and blends autograph positions equally with the $3.90 relic median, implying about 21% autos across 24 positions.
- Series 2 910-series cards and hockey SP-1 appear in ordinary base rotation. Weight their premium above $0.15 at 5% to approximate scarcity. For Canvas and Outburst Silver multiply by the full priced subset mean divided by the selected pool mean before bulk adjustment ($4.42 and $8.79 respective checklist means). These adjustments estimate contribution per draw. They are assumptions, not individual resale quotes or published odds.
- Fixed card lists limit upside. Chrome Update and Bowman Chrome fall below the approximate gross target. Those two and Update Jumbo had no net wins in this sample. Several others fall short of 5%. The model does not invent higher chase prices to reach a win rate.

## Simulation results

Each pair shows before → after. Amounts are USD. Each model ran 1,000 boxes with seed 12345. Net proceeds deduct 12% plus $1 per sold card and assign zero proceeds below $2. ROI subtracts sealed cost and divides by that cost. Wins require strictly exceeding cost.

|Box|Cost|Mean gross|Mean net proceeds|Gross ROI|Net ROI|Net wins|Gross wins|
|---|---:|---:|---:|---:|---:|---:|---:|
|Series 1|239.94|82.51 → 82.51|19.79 → 19.79|-65.6% → -65.6%|-91.8% → -91.8%|0.6% → 0.6%|1.0% → 1.0%|
|Series 2|149.95|354.36 → 98.91|72.04 → 44.06|136.3% → -34.0%|-52.0% → -70.6%|0.9% → 8.0%|100.0% → 15.1%|
|Update Jumbo|374.95|601.45 → 168.82|146.81 → 74.25|60.4% → -55.0%|-60.8% → -80.2%|0.3% → 0.0%|100.0% → 5.6%|
|Chrome Update|444.95|201.37 → 102.53|92.38 → 59.00|-54.7% → -77.0%|-79.2% → -86.7%|0.0% → 0.0%|0.0% → 0.0%|
|Bowman Chrome|579.95|229.69 → 109.09|129.13 → 78.58|-60.4% → -81.2%|-77.7% → -86.5%|0.0% → 0.0%|0.0% → 0.0%|
|Allen & Ginter|189.95|459.28 → 110.65|180.07 → 53.66|141.8% → -41.8%|-5.2% → -71.8%|40.9% → 0.4%|100.0% → 7.6%|
|Chrome Football|509.95|374.59 → 224.72|247.57 → 168.68|-26.5% → -55.9%|-51.5% → -66.9%|0.0% → 13.5%|7.8% → 13.5%|
|Prizm Football|749.95|865.23 → 516.03|603.24 → 410.97|15.4% → -31.2%|-19.6% → -45.2%|17.6% → 0.6%|73.4% → 5.4%|
|Bowman Football|364.95|340.41 → 196.21|149.06 → 145.16|-6.7% → -46.2%|-59.2% → -60.2%|0.0% → 6.2%|45.6% → 7.9%|
|Hoops|189.95|332.84 → 148.11|189.70 → 80.25|75.2% → -22.0%|-0.1% → -57.8%|43.7% → 3.9%|100.0% → 8.4%|
|UD Series 1|139.95|260.17 → 100.72|84.28 → 52.61|85.9% → -28.0%|-39.8% → -62.4%|13.1% → 2.6%|100.0% → 20.0%|
