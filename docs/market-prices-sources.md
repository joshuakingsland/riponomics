# Card values on 18 December 2026

## Sources and pricing rules

The ten [Dave & Adam’s snapshot](dacardworld-top10-sources.md) prices match the catalog. Series 1 retains the [Diamond Cards](https://www.diamondcardsonline.com/2026-topps-series-1-baseball-hobby-box/) $239.94 quote. These are dated asking prices. Series 1 retains its existing exact quotes and tier averages including $0.15 commons. The supplied SportsCardsPro export lacks that main set. The unidentified Other auto or relic draws remain unpriced (243 in this run).

For the other ten products, use the supplied December 18 [SportsCardsPro](https://www.sportscardspro.com/) ungraded snapshot. Match product, normalized player, number, subset and simulated parallel. Ignore incidental photo colors and graded columns. Use untagged autos and plain versions of named parallels. Prizm uses Silver for base and rookie parallels and autos, Red as a proxy for unspecified numbered cards and untagged Emergent or Fireworks inserts. A missing or blank match uses the median positive quote in that group. Samples count input price rows for the primary comparison, not underlying sales. CSV provenance identifies the input and any subsequent adjustment. The numeric JSON and provenance JSON supply the same values at runtime.

- Below $3, base commons receive $0.10 below $1, $0.15 below $1.50, $0.25 below $2 and $0.35 otherwise. Selected stars and key rookies including Ohtani, Judge, Mendoza, Dart, Flagg and McDavid retain 65% with a $0.50 minimum. Ordinary bases at $3 or higher retain their quotes.
- Below $2, halve Rainbow Foil, Silver Pack, Silver Portrait, Rainbow, Pixel Burst, Canvas, Prizm inserts, Base Prizm and plain Refractor quotes for bulk liquidity.

## Hobby hit pools

The simulator samples uniformly within each parallel. Counts approximate shares derived from Checklist Insider hobby odds, including parallel lines. Those lines may overlap, especially for Ginter. Values use plain raw quotes even when the available photo illustrates a numbered or colored version. For example, McGonigle CRA-KM shows a numbered card. Photos do not imply a parallel premium.

- [Bowman Chrome](https://www.checklistinsider.com/2026-bowman-chrome-baseball) has 100 of 104 prospect autos, three rookie autos and one jumbo autograph relic. Match names as well as numbers because multiple players share codes. Omit CPA-LH and CPA-JCI redemption images, unclear CPA-AR and CPA-DT photos, Bowman-only entries and very rare Big Break autos.
- [Chrome Update](https://www.checklistinsider.com/2026-topps-chrome-update-series-baseball) has 11 Rookie Debut, nine regular hobby, four rookie, one Chromeography and one 1991 autograph. Only 11 usable Rookie Debut photos constrain the sample. Luis Morales uses the $9.50 median of 11 priced plain checklist entries. Exclude retail exclusives, suspect comps, Radiating Rookies and triples. Signature Style and Autumn Ascension are unrepresented.
- [Allen & Ginter](https://www.checklistinsider.com/2026-topps-allen-ginter-baseball) has 61 full-size A, 31 B and 30 framed mini relics, 60 framed mini autos, 28 rips and four auto-relics including Bonds and Misiorowski. This approximates 57%, 28%, 13% and 2% respectively. Plates are too rare to represent here.
- [Series 2](https://www.checklistinsider.com/2026-topps-series-2-baseball) expands both sides of the mixed slot to 33 autos and 49 relics. This roughly preserves the former 10 to 14 ratio while reducing chase selection bias. Three redemption images were removed. Club Super Box oversized 91O cards remain outside base, as does the [rare McKenna insert](https://puckjunk.com/2026/10/15/gavin-mckenna-surprise-draft-pick-card-found-in-upper-deck-series-one/) in hockey.

## Returns compared with PR #13

Each product ran 1,000 boxes with seed 12345 at default costs. Net proceeds are after selling costs and before box cost. A net win exceeds box cost. Rare parallel upside is incomplete. After adding photographed Hobby-eligible parallels, prospects, and inserts to Bowman Chrome (+2,546 cards across 91 published Hobby odds) and Chrome Update (+517 cards across 28 Hobby parallels and inserts), both Chrome baseball boxes now reach 32–40% gross recovery with ~1–1.7% net win rates while staying clearly negative EV. These estimates describe the simulator only.

|Box|Cost USD|Mean gross USD|Mean net USD|Net wins|New max gross USD|
|---|---:|---:|---:|---:|---:|
|Series 1|239.94|82.51 → 82.51|19.79 → 19.79|0.6% → 0.6%|483.72|
|Series 2|149.95|129.95 → 89.52|73.32 → 37.73|16.4% → 7.3%|465.06|
|Update Jumbo|374.95|168.82 → 168.82|74.25 → 74.25|0.0% → 0.0%|467.62|
|Chrome Update|444.95|116.16 → 178.19|70.97 → 118.61|0.0% → 1.0%|1590.48|
|Bowman Chrome|579.95|52.43 → 187.32|28.72 → 138.49|0.0% → 1.7%|7628.70|
|Allen & Ginter|189.95|126.28 → 138.01|67.33 → 77.68|6.0% → 8.8%|816.96|
|Chrome Football|509.95|224.72 → 224.72|168.68 → 168.68|13.5% → 13.5%|783.47|
|Prizm Football|749.95|516.03 → 516.03|410.97 → 410.97|0.6% → 0.6%|1101.42|
|Bowman Football|364.95|196.21 → 196.21|145.16 → 145.16|6.2% → 6.2%|762.46|
|Hoops|189.95|148.11 → 148.11|80.25 → 80.25|3.9% → 3.9%|335.28|
|UD Series 1|139.95|95.41 → 95.41|49.14 → 49.14|3.5% → 3.5%|450.90|
