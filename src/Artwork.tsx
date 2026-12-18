import { type CSSProperties, useMemo, useState } from "react";
import { cardTeam, unresolved, type Box, type Card, type Sport } from "./boxes";
import {
  type Artwork,
  type Finish,
  artworkCoverage,
  artworkFor,
} from "./artworkLookup";

type PatternKind =
  | "stripes"
  | "speed"
  | "jumbo"
  | "chrome"
  | "refractor"
  | "vintage"
  | "prizm"
  | "pixel"
  | "ice";

type BoxTheme = {
  bg1: string;
  bg2: string;
  bg3: string;
  accent: string;
  accent2: string;
  ink: string;
  trim: string;
  ball1: string;
  ball2: string;
  ball3: string;
  emblemStroke: string;
  pattern: PatternKind;
  light?: boolean;
};

const themes: Record<string, BoxTheme> = {
  "2026-topps-series-1-baseball-hobby": {
    bg1: "#142d50",
    bg2: "#081e39",
    bg3: "#071529",
    accent: "#de3428",
    accent2: "#f2b824",
    ink: "#fff1ce",
    trim: "#fcecc6",
    ball1: "#fffcf1",
    ball2: "#f7e8c6",
    ball3: "#c6b897",
    emblemStroke: "#b52a22",
    pattern: "stripes",
  },
  "2026-topps-series-2-baseball-hobby": {
    bg1: "#10326b",
    bg2: "#091f48",
    bg3: "#051029",
    accent: "#e63946",
    accent2: "#38bdf8",
    ink: "#f1f6ff",
    trim: "#dbeafe",
    ball1: "#ffffff",
    ball2: "#e8f0fe",
    ball3: "#b8c7e0",
    emblemStroke: "#c92a2a",
    pattern: "speed",
  },
  "2026-topps-update-baseball-hobby-jumbo": {
    bg1: "#0f4c3a",
    bg2: "#093025",
    bg3: "#051c16",
    accent: "#eab308",
    accent2: "#dc2626",
    ink: "#fef9e7",
    trim: "#fde68a",
    ball1: "#fffdf5",
    ball2: "#f5ebd0",
    ball3: "#c4b68f",
    emblemStroke: "#b52a22",
    pattern: "jumbo",
  },
  "2026-topps-chrome-update-baseball-hobby": {
    bg1: "#263042",
    bg2: "#131924",
    bg3: "#090c12",
    accent: "#38bdf8",
    accent2: "#e879f9",
    ink: "#f8fafc",
    trim: "#cbd5e1",
    ball1: "#f8fafc",
    ball2: "#cbd5e1",
    ball3: "#64748b",
    emblemStroke: "#0284c7",
    pattern: "chrome",
  },
  "2026-bowman-chrome-baseball-hobby": {
    bg1: "#0b579c",
    bg2: "#073461",
    bg3: "#041c38",
    accent: "#38bdf8",
    accent2: "#fbbf24",
    ink: "#f0f9ff",
    trim: "#bae6fd",
    ball1: "#f8fafc",
    ball2: "#dbeafe",
    ball3: "#93c5fd",
    emblemStroke: "#0369a1",
    pattern: "refractor",
  },
  "2026-topps-allen-ginter-baseball-hobby": {
    bg1: "#f3e5c8",
    bg2: "#e5d1a8",
    bg3: "#ccb07b",
    accent: "#9e2a2b",
    accent2: "#8f621d",
    ink: "#362012",
    trim: "#7c5321",
    ball1: "#fcf6e8",
    ball2: "#ead9b4",
    ball3: "#bda271",
    emblemStroke: "#8c2323",
    pattern: "vintage",
    light: true,
  },
  "2026-topps-chrome-football-hobby": {
    bg1: "#202a3c",
    bg2: "#101724",
    bg3: "#070b12",
    accent: "#2563eb",
    accent2: "#f59e0b",
    ink: "#f8fafc",
    trim: "#cbd5e1",
    ball1: "#8a4822",
    ball2: "#6b3416",
    ball3: "#3d1c0a",
    emblemStroke: "#f8fafc",
    pattern: "chrome",
  },
  "2025-panini-prizm-football-hobby": {
    bg1: "#182454",
    bg2: "#0e1536",
    bg3: "#070a1c",
    accent: "#ec4899",
    accent2: "#06b6d4",
    ink: "#f8fafc",
    trim: "#e2e8f0",
    ball1: "#924d26",
    ball2: "#6e3516",
    ball3: "#3f1c0a",
    emblemStroke: "#fef3c7",
    pattern: "prizm",
  },
  "2026-bowman-football-hobby": {
    bg1: "#0f4659",
    bg2: "#082b38",
    bg3: "#04171f",
    accent: "#f59e0b",
    accent2: "#dc2626",
    ink: "#f8fafc",
    trim: "#fde68a",
    ball1: "#8f4a24",
    ball2: "#693214",
    ball3: "#3c1a08",
    emblemStroke: "#fffbeb",
    pattern: "stripes",
  },
  "2026-27-topps-hoops-basketball-hobby": {
    bg1: "#1a2547",
    bg2: "#101830",
    bg3: "#080c1a",
    accent: "#f97316",
    accent2: "#fbbf24",
    ink: "#fff7ed",
    trim: "#fed7aa",
    ball1: "#f97316",
    ball2: "#ea580c",
    ball3: "#9a3412",
    emblemStroke: "#1c1917",
    pattern: "pixel",
  },
  "2026-27-upper-deck-series-1-hockey-hobby": {
    bg1: "#0f385c",
    bg2: "#082138",
    bg3: "#04111f",
    accent: "#dc2626",
    accent2: "#7dd3fc",
    ink: "#f0f9ff",
    trim: "#bae6fd",
    ball1: "#e0f2fe",
    ball2: "#bae6fd",
    ball3: "#7dd3fc",
    emblemStroke: "#0f172a",
    pattern: "ice",
  },
  "pennant-league-demo": {
    bg1: "#184733",
    bg2: "#0e2e20",
    bg3: "#071a12",
    accent: "#d63027",
    accent2: "#eab308",
    ink: "#fff1ce",
    trim: "#fde68a",
    ball1: "#fffcf1",
    ball2: "#f7e8c6",
    ball3: "#c6b897",
    emblemStroke: "#b52a22",
    pattern: "stripes",
  },
};

function themeFor(box: Box): BoxTheme {
  return themes[box.id] ?? themes["2026-topps-series-1-baseball-hobby"];
}

/** Sport-distinctive emblem drawn in the center medallion of the pack. */
function Emblem({ sport, stroke }: { sport: Sport; stroke: string }) {
  if (sport === "football") {
    return (
      <g transform="rotate(-22)">
        <ellipse
          rx="46"
          ry="27"
          fill="none"
          stroke={stroke}
          strokeWidth="2.4"
          opacity="0.9"
        />
        <path
          d="M-32 -19Q-24 0 -32 19M32 -19Q24 0 32 19"
          stroke={stroke}
          strokeWidth="2.4"
          fill="none"
        />
        <path
          d="M-18 0H18M-12 -7V7M-4 -7V7M4 -7V7M12 -7V7"
          stroke={stroke}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (sport === "basketball") {
    return (
      <g stroke={stroke} strokeWidth="2.5" fill="none">
        <line x1="-58" y1="0" x2="58" y2="0" />
        <line x1="0" y1="-58" x2="0" y2="58" />
        <path d="M-40 -42Q-12 0 -40 42" />
        <path d="M40 -42Q12 0 40 42" />
      </g>
    );
  }
  if (sport === "hockey") {
    return (
      <g transform="rotate(-22)">
        {/* Crossed hockey sticks */}
        <path
          d="M-32 -34L18 28L34 26M32 -34L-18 28L-34 26"
          stroke={stroke}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Beveled hockey puck */}
        <ellipse cx="0" cy="4" rx="22" ry="9" fill="#0f172a" />
        <rect x="-22" y="-5" width="44" height="9" fill="#1e293b" />
        <ellipse
          cx="0"
          cy="-5"
          rx="22"
          ry="9"
          fill="#334155"
          stroke="#e0f2fe"
          strokeWidth="1.5"
        />
      </g>
    );
  }
  // Baseball stitching
  return (
    <>
      {[0, 180].map((a) => (
        <g
          key={a}
          transform={"rotate(" + a + ")"}
          stroke={stroke}
          strokeWidth="1.7"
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
      ))}
    </>
  );
}

/** Background graphic layer per product pattern. */
function PackBackdrop({ t, id }: { t: BoxTheme; id: string }) {
  if (t.pattern === "vintage") {
    return (
      <>
        <rect
          x="12"
          y="34"
          width="236"
          height="312"
          rx="6"
          fill="none"
          stroke={t.trim}
          strokeWidth="2.5"
        />
        <rect
          x="18"
          y="40"
          width="224"
          height="300"
          rx="3"
          fill="none"
          stroke={t.accent}
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <path
          d="M0 198L260 118V224L0 304Z"
          fill={t.accent}
          opacity="0.12"
        />
      </>
    );
  }
  if (t.pattern === "prizm" || t.pattern === "chrome" || t.pattern === "refractor") {
    return (
      <>
        <polygon
          points="0,90 130,28 260,96 260,260 130,330 0,255"
          fill={t.accent}
          opacity="0.16"
        />
        <polygon
          points="0,150 260,64 260,126 0,212"
          fill={t.accent2}
          opacity="0.22"
        />
        <polygon
          points="0,208 260,112 260,205 0,301"
          fill={t.trim}
          opacity="0.92"
        />
        <polygon
          points="0,216 260,120 260,188 0,284"
          fill={t.accent}
          opacity="0.88"
        />
        <path
          d="M0 195L260 99M0 310L260 214"
          stroke={t.accent2}
          strokeWidth="3.5"
        />
        <rect width="260" height="380" fill={"url(#" + id + "-dots)"} />
      </>
    );
  }
  if (t.pattern === "pixel") {
    return (
      <>
        <g opacity="0.22" fill={t.accent}>
          <rect x="16" y="64" width="22" height="22" />
          <rect x="44" y="86" width="16" height="16" fill={t.accent2} />
          <rect x="210" y="60" width="24" height="24" />
          <rect x="192" y="90" width="16" height="16" fill={t.accent2} />
          <rect x="20" y="280" width="20" height="20" fill={t.accent2} />
          <rect x="218" y="264" width="22" height="22" />
        </g>
        <path d="M0 195L260 94V211L0 312Z" fill={t.trim} />
        <path d="M0 205L260 104V194L0 295Z" fill={t.accent} />
        <path d="M0 189L260 88M0 318L260 217" stroke={t.accent2} strokeWidth="4" />
      </>
    );
  }
  if (t.pattern === "ice") {
    return (
      <>
        <polygon points="0,40 120,120 0,200" fill={t.accent2} opacity="0.14" />
        <polygon points="260,60 140,150 260,240" fill={t.accent2} opacity="0.14" />
        <path d="M0 195L260 98V208L0 305Z" fill={t.trim} />
        <path d="M0 206L260 109V190L0 287Z" fill={t.accent} />
        <path d="M0 188L260 91M0 312L260 215" stroke={t.accent2} strokeWidth="3.5" />
      </>
    );
  }
  // Classic stripes / speed / jumbo
  return (
    <>
      <path d="M0 98L260 39V282L0 326Z" fill={"url(#" + id + "-dots)"} />
      <path d="M0 195L260 94V211L0 312Z" fill={t.trim} />
      <path
        d="M0 201L260 100V113L0 214ZM0 219L260 118V187L0 288ZM0 293L260 192V205L0 306Z"
        fill={t.accent}
      />
      <path
        d="M0 188L260 87M0 319L260 218"
        stroke={t.accent2}
        strokeWidth="4"
      />
    </>
  );
}

export function Pack({ box }: { box: Box }) {
  const { title, subtitle } = box.artwork.wrapper;
  const t = themeFor(box);
  const uid = box.id.replace(/[^a-z0-9]/gi, "");
  const strokeInk = t.light ? "#f8eed7" : t.bg3;
  return (
    <svg
      className="packet"
      viewBox="0 0 260 380"
      role="img"
      aria-label={box.setName + " · simulated " + box.shortFormat + " pack"}
    >
      <defs>
        <linearGradient id={uid + "-ink"} x2=".25" y2="1">
          <stop stopColor={t.bg1} />
          <stop offset=".5" stopColor={t.bg2} />
          <stop offset="1" stopColor={t.bg3} />
        </linearGradient>
        <linearGradient id={uid + "-gloss"}>
          {[
            [0, 0.52],
            [0.015, 0.04],
            [0.042, 0.24],
            [0.08, 0],
            [0.15, 0.14],
            [0.18, 0.03],
            [0.3, 0],
            [0.58, 0.02],
            [0.74, 0.12],
            [0.85, 0],
            [0.91, 0.04],
            [0.945, 0.22],
            [0.965, 0],
            [0.99, 0.36],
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
        <linearGradient id={uid + "-edge"} x2="0" y2="1">
          <stop stopColor="#fff" stopOpacity=".4" />
          <stop offset=".1" stopColor="#fff" stopOpacity=".02" />
          <stop offset=".22" stopOpacity=".5" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".17" />
          <stop offset=".75" stopOpacity=".16" />
          <stop offset=".94" stopOpacity=".56" />
          <stop offset="1" stopColor="#eef" stopOpacity=".32" />
        </linearGradient>
        <pattern
          id={uid + "-crimp"}
          width="4"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <rect width="1.2" height="5" fill="#fff" opacity=".36" />
          <rect x="2" width="1" height="5" opacity=".56" />
        </pattern>
        <pattern
          id={uid + "-dots"}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2.5" cy="2.5" r=".85" fill="#fff" opacity=".12" />
        </pattern>
        <path
          id={uid + "-star"}
          d="M0 -7L1.8 -2L7 -2L3 1L4 6L0 3L-4 6L-3 1L-7 -2L-1.8 -2Z"
        />
        <clipPath id={uid + "-wrap"}>
          <path d="M1 0H259V22L256 37L259 122L257 202L259 345L258 351L260 380H0L2 355L0 346L3 230L1 109L4 28Z" />
        </clipPath>
        <radialGradient id={uid + "-ball"} cx=".4" cy=".28" r=".71">
          <stop stopColor={t.ball1} />
          <stop offset=".8" stopColor={t.ball2} />
          <stop offset="1" stopColor={t.ball3} />
        </radialGradient>
      </defs>
      <g
        clipPath={"url(#" + uid + "-wrap)"}
        fill={t.ink}
        fontFamily="Barlow Condensed"
        fontWeight="700"
        textAnchor="middle"
      >
        <rect width="260" height="380" fill={"url(#" + uid + "-ink)"} />
        <PackBackdrop t={t} id={uid} />
        <g transform="translate(130 55)">
          <path d="M-91 0h42M49 0h42" stroke={t.trim} strokeWidth="1.25" />
          <use href={"#" + uid + "-star"} x="-35" fill={t.accent} />
          <use href={"#" + uid + "-star"} x="35" fill={t.accent} />
          <text y="7" fontSize="21" letterSpacing="1.5">
            {box.year}
          </text>
        </g>
        <g transform="translate(133 144) rotate(22)">
          <circle
            r="65"
            fill={t.light ? "#52321d" : t.bg3}
            stroke={t.trim}
            strokeWidth="3"
          />
          <circle r="57" fill={"url(#" + uid + "-ball)"} />
          <Emblem sport={box.sport} stroke={t.emblemStroke} />
        </g>
        <g transform="rotate(-8 130 218)">
          <text
            x="127"
            y="237"
            fontFamily="Lobster"
            fontWeight="400"
            fontSize="72"
            stroke={strokeInk}
            strokeWidth="13"
            paintOrder="stroke"
            textLength="224"
            lengthAdjust="spacingAndGlyphs"
          >
            {title}
          </text>
          <path
            d="M31 260Q111 234 229 246L224 254Q136 244 31 260"
            stroke={strokeInk}
            strokeLinejoin="round"
            strokeWidth="8"
            paintOrder="stroke"
          />
          <text
            x="127"
            y="235"
            fontFamily="Lobster"
            fontWeight="400"
            fontSize="72"
            textLength="224"
            lengthAdjust="spacingAndGlyphs"
          >
            {title}
          </text>
          <text
            x="135"
            y="277"
            letterSpacing="4.6"
            fontSize="20"
            stroke={strokeInk}
            strokeWidth="5"
            paintOrder="stroke"
          >
            {subtitle}
          </text>
        </g>
        <g fill={t.accent}>
          <use href={"#" + uid + "-star"} x="50" y="309" />
          <use href={"#" + uid + "-star"} x="210" y="309" />
        </g>
        <text x="131" y="317" fontSize="24" letterSpacing="3.5">
          {box.model.sport.toUpperCase()}
        </text>
        <text x="131" y="338" fontSize="12" letterSpacing="2.4">
          {box.cardsPerPack} TRADING CARDS
        </text>
        {[0, 354].map((y) => (
          <g key={y}>
            <rect y={y} width="260" height="26" fill={"url(#" + uid + "-crimp)"} />
            <rect y={y} width="260" height="26" fill={"url(#" + uid + "-edge)"} />
          </g>
        ))}
        <path
          fill="#fff"
          opacity=".12"
          d="M2 28L51 38L12 35L25 90ZM224 25L260 29L248 67L246 34ZM257 353L223 351L253 344L238 290ZM3 335L23 296L11 340L56 353L6 350Z"
        />
        <rect width="260" height="380" fill={"url(#" + uid + "-gloss)"} />
      </g>
    </svg>
  );
}

// Finishes whose frame takes its color from the parallel name.
const tinted = new Set<Finish>(["rainbow", "foilboard", "color"]);
const tints: [RegExp, string][] = [
  [/yellow/i, "#eab308"],
  [/purple/i, "#7e22ce"],
  [/blue/i, "#1d4ed8"],
  [/green/i, "#15803d"],
  [/aqua/i, "#0891b2"],
  [/orange/i, "#ea580c"],
  [/black/i, "#1f2937"],
  [/red/i, "#dc2626"],
  [/gold/i, "#d97706"],
  [/silver|outburst/i, "#94a3b8"],
  [/rainbow|prizm|refractor|pixel/i, "#0284c7"],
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
  const t = themeFor(box);
  if (!box.demo) {
    const multi = card.player.includes(" / ");
    const category = box.groupOf(card.parallel) ?? "Base";
    const words = card.player.split(" ");
    const size = multi
      ? 9
      : Math.min(
          20,
          136 / Math.max(...words.map((w) => w.length)),
          52 / words.length,
        );
    const parallelTint = tints.find(([re]) => re.test(card.parallel))?.[1];
    const isAuto = /auto/i.test(card.parallel);
    const isRelic = /relic|material|swatch/i.test(card.parallel);
    const isYoungGuns = /young guns/i.test(card.parallel);
    const isFoil =
      category === "Parallel" ||
      category === "Hit" ||
      /refractor|prizm|rainbow|foil|outburst|pixel|gold|silver|aces|lumber/i.test(
        card.parallel,
      );

    const cardStyle = {
      "--card-bg1": t.bg1,
      "--card-bg2": t.bg3,
      "--card-accent": parallelTint ?? t.accent,
      "--card-accent2": t.accent2,
      "--card-trim": t.trim,
      "--card-ink": t.ink,
    } as CSSProperties;

    return (
      <div
        className={
          "playerCard official " +
          category +
          (card.parallel === "Gold" ? " Gold" : "") +
          (t.light ? " vintageCard" : "") +
          (isFoil ? " foilCard" : "")
        }
        style={cardStyle}
      >
        <div>
          <header>
            <span>{box.genericCards ? box.brand : "#" + card.number}</span>
            <span className="cardYear">{box.artwork.cardLabel}</span>
          </header>

          <div className="cardCenter">
            <strong style={{ fontSize: size + "cqw" }}>
              {multi
                ? card.player
                    .split(" / ")
                    .map((name) => <span key={name}>{name}</span>)
                : words.map((word, i) => <span key={i}>{word}</span>)}
            </strong>
            {cardTeam(box, card) && (
              <p style={{ fontSize: multi ? "5.7cqw" : "7.5cqw" }}>
                {cardTeam(box, card)}
              </p>
            )}
          </div>

          {isAuto && (
            <div className="autoFlourish" aria-hidden="true">
              <svg viewBox="0 0 120 26" className="sigSvg">
                <path
                  d="M6 19C18 4 28 24 41 11C50 3 56 22 69 13C81 5 94 18 114 10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          )}

          {isRelic && !isAuto && (
            <div className="relicSwatch" aria-hidden="true">
              <span>MEMORABILIA</span>
            </div>
          )}

          <div className="cardFoot">
            <b>
              {card.parallel === unresolved
                ? "Unresolved hit"
                : isYoungGuns
                  ? "Young Guns · RC"
                  : card.parallel}
            </b>
            <small>{card.subset === "Hit" ? "Box hit" : card.subset}</small>
          </div>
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
