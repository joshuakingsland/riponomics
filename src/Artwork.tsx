import { type CSSProperties, useMemo, useState } from "react";
import { cardTeam, unresolved, type Box, type Card, type Sport } from "./boxes";
import {
  type Artwork,
  type Finish,
  artworkCoverage,
  artworkFor,
} from "./artworkLookup";
/** Ball or emblem in the middle of the pack. Stitching is for baseball only. */
function Emblem({ sport }: { sport: Sport }) {
  if (sport !== "baseball")
    return (
      <use
        href="#star"
        transform="rotate(-22) scale(6)"
        fill="#b52a22"
        stroke="none"
      />
    );
  return [0, 180].map((a) => (
    <g
      key={a}
      transform={"rotate(" + a + ")"}
      stroke="#b52a22"
      strokeWidth="1.6"
      fill="none"
    >
      <path d="M-42 -41Q0 -9 42 -41" />
      {Array.from({ length: 13 }, (_, i) => {
        const x = (i - 6) * 6.4;
        return (
          <path
            key={i}
            transform={
              "translate(" +
              x +
              " " +
              (-25 - x * x * 0.009) +
              ") rotate(" +
              -x +
              ")"
            }
            d="M-2 -4L1 0L-2 4"
          />
        );
      })}
    </g>
  ));
}
export function Pack({ box }: { box: Box }) {
  const { title, subtitle } = box.artwork.wrapper;
  return (
    <svg
      className="packet"
      viewBox="0 0 260 380"
      role="img"
      aria-label={box.setName + " · simulated " + box.shortFormat + " pack"}
    >
      <defs>
        <linearGradient id="ink" x2=".25" y2="1">
          <stop stopColor="#142d50" />
          <stop offset=".5" stopColor="#081e39" />
          <stop offset="1" stopColor="#071529" />
        </linearGradient>
        <linearGradient id="gloss">
          {[
            [0, 0.56],
            [0.012, 0.04],
            [0.038, 0.26],
            [0.078, 0],
            [0.145, 0.14],
            [0.175, 0.03],
            [0.28, 0],
            [0.58, 0.02],
            [0.74, 0.1],
            [0.85, 0],
            [0.904, 0.04],
            [0.941, 0.22],
            [0.963, 0],
            [0.99, 0.4],
            [1, 0.02],
          ].map(([offset, opacity]) => (
            <stop
              key={offset}
              offset={offset}
              stopColor="#edf5ff"
              stopOpacity={opacity}
            />
          ))}
        </linearGradient>
        <linearGradient id="edge" x2="0" y2="1">
          <stop stopColor="#fff" stopOpacity=".4" />
          <stop offset=".1" stopColor="#fff" stopOpacity=".02" />
          <stop offset=".22" stopOpacity=".5" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".17" />
          <stop offset=".75" stopOpacity=".16" />
          <stop offset=".94" stopOpacity=".56" />
          <stop offset="1" stopColor="#eef" stopOpacity=".32" />
        </linearGradient>
        <pattern id="crimp" width="4" height="5" patternUnits="userSpaceOnUse">
          <rect width="1.2" height="5" fill="#fff" opacity=".36" />
          <rect x="2" width="1" height="5" opacity=".56" />
        </pattern>
        <pattern id="dots" width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".85" fill="#fff" opacity=".13" />
        </pattern>
        <path
          id="star"
          d="M0 -7L1.8 -2L7 -2L3 1L4 6L0 3L-4 6L-3 1L-7 -2L-1.8 -2Z"
        />
        <clipPath id="wrap">
          <path d="M1 0H259V22L256 37L259 122L257 202L259 345L258 351L260 380H0L2 355L0 346L3 230L1 109L4 28Z" />
        </clipPath>
        <radialGradient id="ball" cx=".4" cy=".28" r=".71">
          <stop stopColor="#fffcf1" />
          <stop offset=".8" stopColor="#f7e8c6" />
          <stop offset="1" stopColor="#c6b897" />
        </radialGradient>
      </defs>
      <g
        clipPath="url(#wrap)"
        fill="#fff1ce"
        fontFamily="Barlow Condensed"
        fontWeight="700"
        textAnchor="middle"
      >
        <rect width="260" height="380" fill="url(#ink)" />
        <path d="M0 98L260 39V282L0 326Z" fill="url(#dots)" />
        <path d="M0 195L260 94V211L0 312Z" fill="#fff0cc" />
        <path
          d="M0 201L260 100V113L0 214ZM0 219L260 118V187L0 288ZM0 293L260 192V205L0 306Z"
          fill="#de3428"
        />
        <path
          d="M0 188L260 87M0 319L260 218"
          stroke="#e7352d"
          strokeWidth="4"
        />
        <g transform="translate(130 55)">
          <path d="M-91 0h42M49 0h42" stroke="#ecd9ab" strokeWidth="1.25" />
          <use href="#star" x="-35" fill="#ed3a2b" />
          <use href="#star" x="35" fill="#ed3a2b" />
          <text y="7" fontSize="21" letterSpacing="1.5">
            {box.year}
          </text>
        </g>
        <g transform="translate(133 146) rotate(22)">
          <circle r="67" fill="#081a32" stroke="#fcecc6" strokeWidth="3" />
          <circle r="59" fill="url(#ball)" />
          <Emblem sport={box.sport} />
        </g>
        <g transform="rotate(-8 130 218)">
          <text
            x="127"
            y="237"
            fontFamily="Lobster"
            fontWeight="400"
            fontSize="75"
            stroke="#091b35"
            strokeWidth="13"
            paintOrder="stroke"
            textLength="227"
            lengthAdjust="spacingAndGlyphs"
          >
            {title}
          </text>
          <path
            d="M31 260Q111 234 229 246L224 254Q136 244 31 260"
            stroke="#091b35"
            strokeLinejoin="round"
            strokeWidth="8"
            paintOrder="stroke"
          />
          <text
            x="127"
            y="235"
            fontFamily="Lobster"
            fontWeight="400"
            fontSize="75"
            textLength="227"
            lengthAdjust="spacingAndGlyphs"
          >
            {title}
          </text>
          <text
            x="135"
            y="277"
            letterSpacing="5.4"
            fontSize="21"
            stroke="#0a1d37"
            strokeWidth="5"
            paintOrder="stroke"
          >
            {subtitle}
          </text>
        </g>
        <g fill="#e63e30">
          <use href="#star" x="53" y="309" />
          <use href="#star" x="207" y="309" />
        </g>
        <text x="131" y="317" fontSize="25" letterSpacing="3.5">
          {box.model.sport.toUpperCase()}
        </text>
        <text x="131" y="338" fontSize="12" letterSpacing="2.4">
          {box.cardsPerPack} TRADING CARDS
        </text>
        {[0, 354].map((y) => (
          <g key={y}>
            <rect y={y} width="260" height="26" fill="url(#crimp)" />
            <rect y={y} width="260" height="26" fill="url(#edge)" />
          </g>
        ))}
        <path
          fill="#fff"
          opacity=".12"
          d="M2 28L51 38L12 35L25 90ZM224 25L260 29L248 67L246 34ZM257 353L223 351L253 344L238 290ZM3 335L23 296L11 340L56 353L6 350Z"
        />
        <rect width="260" height="380" fill="url(#gloss)" />
      </g>
    </svg>
  );
}
// Finishes whose frame takes its color from the parallel name.
const tinted = new Set<Finish>(["rainbow", "foilboard", "color"]);
const tints: [RegExp, string][] = [
  [/yellow/i, "#f4d51f"],
  [/purple/i, "#7d3fb0"],
  [/blue/i, "#1f62c4"],
  [/green/i, "#1f8a4c"],
  [/aqua/i, "#19b3b8"],
  [/orange/i, "#ee7a1c"],
  [/black/i, "#23262d"],
  [/red/i, "#c92a2a"],
  [/gold/i, "#d9a521"],
];
const kindLabels = {
  parallel: "Parallel",
  insert: "Insert",
  autograph: "Autograph",
  relic: "Relic",
};
function PhotoCard({
  art,
  failed,
}: {
  art: Exclude<Artwork, { kind: "svg" }>;
  failed: () => void;
}) {
  const image = (
    // Plain img keeps the standalone HTML build free of the Next image server.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={art.src} alt={art.alt} draggable={false} onError={failed} />
  );
  const shape = art.landscape ? " landscape" : "";
  if (art.kind === "exact")
    return <div className={"playerCard photo" + shape}>{image}</div>;
  const tint = tints.find(([pattern]) => pattern.test(art.label))?.[1];
  return (
    <div
      className={"playerCard photo simulated " + art.finish + shape}
      style={
        tint && tinted.has(art.finish)
          ? ({ "--frame": tint } as CSSProperties)
          : undefined
      }
    >
      <div>
        <header>
          <mark>Simulated</mark>
          <small>{kindLabels[art.variant]}</small>
        </header>
        {image}
        <footer>
          <b>{art.label}</b>
          {art.serial && <i>/{art.serial}</i>}
        </footer>
      </div>
    </div>
  );
}
export function ArtworkCoverage({ box }: { box: Box }) {
  const { base, variants } = useMemo(
    () => artworkCoverage(box.knownCards, artworkFor(box)),
    [box],
  );
  const n = (x: number) => x.toLocaleString("en-US");
  return (
    <div className="artCoverage">
      <div className="line">
        <b>Artwork coverage</b>
        <span>
          {n(base.exact)} / {n(base.total)} base photos
        </span>
      </div>
      <progress
        aria-label="Base cards with photo artwork"
        value={base.exact}
        max={base.total || 1}
      />
      <p>
        Of {n(variants.total)} variants, {n(variants.exact)} have their own
        photo and {n(variants.simulated)} show the base photo in a simulated
        frame. The other {n(base.svg + variants.svg)} cards use our original
        design.
      </p>
    </div>
  );
}
export function PlayerCard({ box, card }: { box: Box; card: Card }) {
  const [failedSrc, fail] = useState<string | null>(null);
  const art = artworkFor(box)(card);
  if (art.kind === "svg" || art.src === failedSrc)
    return <OriginalCard box={box} card={card} />;
  return <PhotoCard key={art.src} art={art} failed={() => fail(art.src)} />;
}
function OriginalCard({ box, card }: { box: Box; card: Card }) {
  if (!box.demo) {
    const multi = card.player.includes(" / ");
    const category = box.groupOf(card.parallel) ?? "Base";
    const words = card.player.split(" ");
    const size = multi
      ? 9
      : Math.min(
          21,
          142 / Math.max(...words.map((w) => w.length)),
          55 / words.length,
        );
    return (
      <div
        className={
          "playerCard official " +
          category +
          " " +
          (card.parallel === "Gold" ? "Gold" : "")
        }
      >
        <div>
          <header>
            {box.genericCards ? box.brand : "#" + card.number}{" "}
            <span>{box.artwork.cardLabel}</span>
          </header>
          <strong style={{ fontSize: size + "cqw" }}>
            {multi
              ? card.player
                  .split(" / ")
                  .map((name) => <span key={name}>{name}</span>)
              : words.map((word, i) => <span key={i}>{word}</span>)}
          </strong>
          <p style={{ fontSize: multi ? "5.7cqw" : "7.7cqw" }}>
            {cardTeam(box, card)}
          </p>
          <b>
            {card.parallel === unresolved ? "Unresolved hit" : card.parallel}
          </b>
          <small>{card.subset === "Hit" ? "Box hit" : card.subset}</small>
        </div>
      </div>
    );
  }
  return (
    <div className={"playerCard " + card.parallel}>
      <div>
        <header>
          #{card.number} <span>{box.artwork.cardLabel}</span>
        </header>
        <strong>
          {card.player.split(" ").map((w) => (
            <span key={w}>{w} </span>
          ))}
        </strong>
        <p>{card.team}</p>
        <b>{card.parallel}</b>
        <small>{card.subset}</small>
      </div>
    </div>
  );
}
