import { useMemo, useState } from "react";
import { cardTeam, unresolved, type Box, type Card, type Sport } from "./boxes";
import {
  type Artwork,
  artworkCoverage,
  artworkFor,
  artworkSrc,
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

type CardArch =
  | "flagship"
  | "chrome"
  | "prizm"
  | "vintage"
  | "hoops"
  | "hockey";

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
  arch: CardArch;
  banner: string;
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
    arch: "flagship",
    banner: "HOBBY EDITION · 75TH",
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
    arch: "flagship",
    banner: "SERIES 2 · HOBBY",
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
    arch: "flagship",
    banner: "HOBBY JUMBO · 40 CARDS",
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
    arch: "chrome",
    banner: "CHROME UPDATE · HOBBY",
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
    arch: "chrome",
    banner: "BOWMAN CHROME · 2 AUTOS",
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
    arch: "vintage",
    banner: "EST. 1887 · HERITAGE",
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
    arch: "chrome",
    banner: "CHROME FOOTBALL · HOBBY",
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
    arch: "prizm",
    banner: "PRIZM HOBBY · 2 AUTOS",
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
    arch: "chrome",
    banner: "BOWMAN FOOTBALL · HOBBY",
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
    arch: "hoops",
    banner: "NBA HOOPS · HOBBY",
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
    arch: "hockey",
    banner: "YOUNG GUNS · HOBBY",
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
    arch: "flagship",
    banner: "PENNANT LEAGUE · DEMO",
  },
};

function themeFor(box: Box): BoxTheme {
  return themes[box.id] ?? themes["2026-topps-series-1-baseball-hobby"];
}

type TeamPalette = { primary: string; secondary: string; abbr: string };

const mlbTeams: [RegExp, TeamPalette][] = [
  [/yankees/i, { primary: "#0c2340", secondary: "#c4ced4", abbr: "NYY" }],
  [/dodgers/i, { primary: "#005a9c", secondary: "#ef3e42", abbr: "LAD" }],
  [/red sox/i, { primary: "#bd3039", secondary: "#0c2340", abbr: "BOS" }],
  [/orioles/i, { primary: "#df4601", secondary: "#1a1a1a", abbr: "BAL" }],
  [/royals/i, { primary: "#004687", secondary: "#bd9b60", abbr: "KC" }],
  [/cubs/i, { primary: "#0e3386", secondary: "#cc3433", abbr: "CHC" }],
  [/pirates/i, { primary: "#27251f", secondary: "#fdb827", abbr: "PIT" }],
  [/brewers/i, { primary: "#12284b", secondary: "#ffc52f", abbr: "MIL" }],
  [/phillies/i, { primary: "#e81828", secondary: "#002d72", abbr: "PHI" }],
  [/braves/i, { primary: "#13274f", secondary: "#ce1141", abbr: "ATL" }],
  [/mets/i, { primary: "#002d72", secondary: "#ff5910", abbr: "NYM" }],
  [/astros/i, { primary: "#002d62", secondary: "#eb6e1f", abbr: "HOU" }],
  [/mariners/i, { primary: "#0c2c56", secondary: "#005c5c", abbr: "SEA" }],
  [/padres/i, { primary: "#2f241d", secondary: "#ffc425", abbr: "SD" }],
  [/athletics/i, { primary: "#003831", secondary: "#efb21e", abbr: "ATH" }],
  [/giants/i, { primary: "#27251f", secondary: "#fd5a1e", abbr: "SF" }],
  [/cardinals/i, { primary: "#c41e3a", secondary: "#0c2340", abbr: "STL" }],
  [/reds/i, { primary: "#c6011f", secondary: "#1a1a1a", abbr: "CIN" }],
  [/guardians/i, { primary: "#00385d", secondary: "#e50022", abbr: "CLE" }],
  [/tigers/i, { primary: "#0c2340", secondary: "#fa4616", abbr: "DET" }],
  [/twins/i, { primary: "#002b5c", secondary: "#d31145", abbr: "MIN" }],
  [/white sox/i, { primary: "#27251f", secondary: "#c4ced4", abbr: "CWS" }],
  [/angels/i, { primary: "#ba0021", secondary: "#003263", abbr: "LAA" }],
  [/rangers/i, { primary: "#003278", secondary: "#c0111f", abbr: "TEX" }],
  [/blue jays/i, { primary: "#134a8e", secondary: "#e8291c", abbr: "TOR" }],
  [/rays/i, { primary: "#092c5c", secondary: "#8fbce6", abbr: "TB" }],
  [/marlins/i, { primary: "#00a3e0", secondary: "#ef3340", abbr: "MIA" }],
  [/nationals/i, { primary: "#ab0003", secondary: "#14225a", abbr: "WSH" }],
  [/diamondbacks|d-backs/i, { primary: "#a71930", secondary: "#e3d4ad", abbr: "AZ" }],
  [/rockies/i, { primary: "#333366", secondary: "#c4ced4", abbr: "COL" }],
];

function teamPalette(team: string, t: BoxTheme): TeamPalette {
  if (team) {
    const found = mlbTeams.find(([re]) => re.test(team));
    if (found) return found[1];
  }
  const abbr = team
    ? team
        .split(/\s+/)
        .map((w) => w[0])
        .join("")
        .slice(0, 3)
        .toUpperCase()
    : t.banner.slice(0, 3);
  return { primary: t.bg1, secondary: t.accent, abbr };
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

/** Deterministic cursive SVG signature path varied per player name. */
function signaturePath(name: string): string {
  const h = hashStr(name);
  const v1 = 6 + (h % 8);
  const v2 = 15 + ((h >> 3) % 7);
  const v3 = 5 + ((h >> 6) % 9);
  const v4 = 14 + ((h >> 9) % 8);
  const v5 = 7 + ((h >> 12) % 8);
  const tail = 10 + ((h >> 15) % 8);
  return `M12 ${v2} C22 ${v1}, 28 ${v4 + 3}, 39 ${v3} C47 ${v1 - 2}, 52 ${v2 + 4}, 64 ${v5} C73 ${v3 + 1}, 82 ${v4 + 2}, 96 ${v1 + 3} C106 ${v5 + 2}, 118 ${tail}, 136 ${v3 + 4} M26 ${v4 + 6} Q78 ${v4 + 2} 128 ${v4 + 5}`;
}

/** Extract serial run denominator if parallel implies one. */
function serialStamp(card: Card): string | null {
  if (card.serial) {
    const n = (hashStr(card.id) % card.serial) + 1;
    return `${String(n).padStart(String(card.serial).length, "0")}/${card.serial}`;
  }
  const m = card.parallel.match(/\/(\d+)/);
  if (m) {
    const denom = Number(m[1]);
    const n = (hashStr(card.id) % denom) + 1;
    return `${String(n).padStart(Math.min(3, m[1].length), "0")}/${denom}`;
  }
  if (/^gold$/i.test(card.parallel)) {
    const n = (hashStr(card.id) % 2026) + 1;
    return `${String(n).padStart(4, "0")}/2026`;
  }
  if (/black rainbow/i.test(card.parallel)) {
    const n = (hashStr(card.id) % 10) + 1;
    return `${String(n).padStart(2, "0")}/10`;
  }
  if (/red rainbow/i.test(card.parallel)) {
    const n = (hashStr(card.id) % 5) + 1;
    return `0${n}/5`;
  }
  if (/orange rainbow/i.test(card.parallel)) {
    const n = (hashStr(card.id) % 25) + 1;
    return `${String(n).padStart(2, "0")}/25`;
  }
  if (/gold rainbow/i.test(card.parallel)) {
    const n = (hashStr(card.id) % 50) + 1;
    return `${String(n).padStart(2, "0")}/50`;
  }
  if (/green rainbow/i.test(card.parallel)) {
    const n = (hashStr(card.id) % 99) + 1;
    return `${String(n).padStart(2, "0")}/99`;
  }
  if (/blue rainbow/i.test(card.parallel)) {
    const n = (hashStr(card.id) % 150) + 1;
    return `${String(n).padStart(3, "0")}/150`;
  }
  if (/purple rainbow/i.test(card.parallel)) {
    const n = (hashStr(card.id) % 250) + 1;
    return `${String(n).padStart(3, "0")}/250`;
  }
  if (/numbered prizm/i.test(card.parallel)) {
    const n = (hashStr(card.id) % 99) + 1;
    return `${String(n).padStart(2, "0")}/99`;
  }
  return null;
}

/** Sport-distinctive emblem drawn in the center medallion of the pack or generic card. */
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
          opacity="0.95"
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
        <path
          d="M-32 -34L18 28L34 26M32 -34L-18 28L-34 26"
          stroke={stroke}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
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

/** Background graphic layer per product pattern on the sealed foil pack. */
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
        <path d="M0 198L260 118V224L0 304Z" fill={t.accent} opacity="0.12" />
      </>
    );
  }
  if (
    t.pattern === "prizm" ||
    t.pattern === "chrome" ||
    t.pattern === "refractor"
  ) {
    return (
      <>
        <polygon
          points="0,90 130,28 260,96 260,260 130,330 0,255"
          fill={t.accent}
          opacity="0.18"
        />
        <polygon
          points="0,150 260,64 260,126 0,212"
          fill={t.accent2}
          opacity="0.24"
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
        <g opacity="0.24" fill={t.accent}>
          <rect x="16" y="64" width="22" height="22" />
          <rect x="44" y="86" width="16" height="16" fill={t.accent2} />
          <rect x="210" y="60" width="24" height="24" />
          <rect x="192" y="90" width="16" height="16" fill={t.accent2} />
          <rect x="20" y="280" width="20" height="20" fill={t.accent2} />
          <rect x="218" y="264" width="22" height="22" />
        </g>
        <path d="M0 195L260 94V211L0 312Z" fill={t.trim} />
        <path d="M0 205L260 104V194L0 295Z" fill={t.accent} />
        <path
          d="M0 189L260 88M0 318L260 217"
          stroke={t.accent2}
          strokeWidth="4"
        />
      </>
    );
  }
  if (t.pattern === "ice") {
    return (
      <>
        <polygon points="0,40 120,120 0,200" fill={t.accent2} opacity="0.16" />
        <polygon
          points="260,60 140,150 260,240"
          fill={t.accent2}
          opacity="0.16"
        />
        <path d="M0 195L260 98V208L0 305Z" fill={t.trim} />
        <path d="M0 206L260 109V190L0 287Z" fill={t.accent} />
        <path
          d="M0 188L260 91M0 312L260 215"
          stroke={t.accent2}
          strokeWidth="3.5"
        />
      </>
    );
  }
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

// The supplied box file for these products is a "no image available" graphic.
const missingBoxPhotos = new Set(["2026-topps-allen-ginter-baseball-hobby"]);

export function boxPhotoSrc(box: Box): string | null {
  if (missingBoxPhotos.has(box.id)) return null;
  const photo = box.artwork.samples.find((s) => s.id === "box");
  return photo ? artworkSrc(photo, box.artwork.path) : null;
}

/** "2026 Topps Allen & Ginter Baseball" becomes "ALLEN & GINTER". */
const shortSetName = (box: Box) =>
  box.setName
    .replace(/^\d{4}(-\d{2})? /, "")
    .replace(/^Topps /, "")
    .replace(/ (Baseball|Football|Basketball|Hockey)$/, "")
    .toUpperCase();

/** Set name and year in type, for boxes that have no usable photo. */
function BoxWordmark({ box }: { box: Box }) {
  return (
    <>
      <b>{shortSetName(box)}</b>{" "}
      <small>{box.year}</small>
    </>
  );
}

/** Box photo for the header and picker. Decorative: the name is always beside it. */
export function BoxThumb({
  box,
  className = "",
  lazy = false,
}: {
  box: Box;
  className?: string;
  lazy?: boolean;
}) {
  const src = boxPhotoSrc(box);
  if (!src)
    return (
      <span className={(className + " boxThumbFallback").trim()} aria-hidden>
        <BoxWordmark box={box} />
      </span>
    );
  return (
    // Plain img keeps the standalone HTML build free of the Next image server.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className || undefined}
      src={src}
      alt={box.setName}
      loading={lazy ? "lazy" : undefined}
      decoding={lazy ? "async" : undefined}
    />
  );
}

export function Pack({ box }: { box: Box }) {
  const photo = boxPhotoSrc(box);
  if (photo) {
    return (
      // Plain img keeps the standalone HTML build free of the Next image server.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className="packet packetPhoto"
        src={photo}
        alt={box.name + " sealed hobby box"}
        draggable={false}
      />
    );
  }
  if (missingBoxPhotos.has(box.id))
    return (
      <div
        className="packet packetFallback"
        role="img"
        aria-label={box.name + " (no box photo available)"}
      >
        <BoxWordmark box={box} />
      </div>
    );
  const { title, subtitle } = box.artwork.wrapper;
  const t = themeFor(box);
  const uid = "pk-" + box.id.replace(/[^a-z0-9]/gi, "");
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
            [0, 0.56],
            [0.015, 0.04],
            [0.042, 0.26],
            [0.08, 0],
            [0.15, 0.16],
            [0.18, 0.03],
            [0.3, 0],
            [0.56, 0.03],
            [0.74, 0.14],
            [0.85, 0],
            [0.91, 0.04],
            [0.945, 0.24],
            [0.965, 0],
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
        <linearGradient id={uid + "-edge"} x2="0" y2="1">
          <stop stopColor="#fff" stopOpacity=".44" />
          <stop offset=".1" stopColor="#fff" stopOpacity=".02" />
          <stop offset=".22" stopOpacity=".52" />
          <stop offset=".45" stopColor="#fff" stopOpacity=".19" />
          <stop offset=".75" stopOpacity=".18" />
          <stop offset=".94" stopOpacity=".58" />
          <stop offset="1" stopColor="#eef" stopOpacity=".35" />
        </linearGradient>
        <pattern
          id={uid + "-crimp"}
          width="4"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <rect width="1.2" height="5" fill="#fff" opacity=".4" />
          <rect x="2" width="1" height="5" opacity=".58" />
        </pattern>
        <pattern
          id={uid + "-dots"}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2.5" cy="2.5" r=".85" fill="#fff" opacity=".13" />
        </pattern>
        <path
          id={uid + "-star"}
          d="M0 -7L1.8 -2L7 -2L3 1L4 6L0 3L-4 6L-3 1L-7 -2L-1.8 -2Z"
        />
        <clipPath id={uid + "-wrap"}>
          <path d="M1 0H259V22L256 37L259 122L257 202L259 345L258 351L260 380H0L2 355L0 346L3 230L1 109L4 28Z" />
        </clipPath>
        <radialGradient id={uid + "-ball"} cx=".38" cy=".26" r=".72">
          <stop stopColor={t.ball1} />
          <stop offset=".78" stopColor={t.ball2} />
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
        {/* Top edition ribbon */}
        <rect
          x="38"
          y="33"
          width="184"
          height="16"
          rx="8"
          fill={t.light ? "#362012" : "#00000055"}
          stroke={t.trim}
          strokeWidth="0.9"
        />
        <text
          x="130"
          y="44"
          fontSize="10"
          letterSpacing="1.8"
          fill={t.light ? "#f8eed7" : t.trim}
        >
          {t.banner}
        </text>
        <g transform="translate(130 67)">
          <path d="M-86 0h38M48 0h38" stroke={t.trim} strokeWidth="1.25" />
          <use href={"#" + uid + "-star"} x="-34" fill={t.accent} />
          <use href={"#" + uid + "-star"} x="34" fill={t.accent} />
          <text y="6" fontSize="19" letterSpacing="1.5">
            {box.year}
          </text>
        </g>
        <g transform="translate(133 149) rotate(22)">
          <circle
            r="62"
            fill={t.light ? "#52321d" : t.bg3}
            stroke={t.trim}
            strokeWidth="3"
          />
          <circle r="54" fill={"url(#" + uid + "-ball)"} />
          <Emblem sport={box.sport} stroke={t.emblemStroke} />
        </g>
        <g transform="rotate(-8 130 220)">
          <text
            x="127"
            y="239"
            fontFamily="Lobster"
            fontWeight="400"
            fontSize="70"
            stroke={strokeInk}
            strokeWidth="13"
            paintOrder="stroke"
            textLength="222"
            lengthAdjust="spacingAndGlyphs"
          >
            {title}
          </text>
          <path
            d="M31 261Q111 236 229 248L224 256Q136 246 31 261"
            stroke={strokeInk}
            strokeLinejoin="round"
            strokeWidth="8"
            paintOrder="stroke"
          />
          <text
            x="127"
            y="237"
            fontFamily="Lobster"
            fontWeight="400"
            fontSize="70"
            textLength="222"
            lengthAdjust="spacingAndGlyphs"
          >
            {title}
          </text>
          <text
            x="135"
            y="279"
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
          <use href={"#" + uid + "-star"} x="50" y="311" />
          <use href={"#" + uid + "-star"} x="210" y="311" />
        </g>
        <text x="131" y="319" fontSize="23" letterSpacing="3.5">
          {box.model.sport.toUpperCase()}
        </text>
        <text x="131" y="339" fontSize="12" letterSpacing="2.4">
          {box.cardsPerPack} TRADING CARDS
        </text>
        {[0, 354].map((y) => (
          <g key={y}>
            <rect
              y={y}
              width="260"
              height="26"
              fill={"url(#" + uid + "-crimp)"}
            />
            <rect
              y={y}
              width="260"
              height="26"
              fill={"url(#" + uid + "-edge)"}
            />
          </g>
        ))}
        <path
          fill="#fff"
          opacity=".14"
          d="M2 28L51 38L12 35L25 90ZM224 25L260 29L248 67L246 34ZM257 353L223 351L253 344L238 290ZM3 335L23 296L11 340L56 353L6 350Z"
        />
        <rect width="260" height="380" fill={"url(#" + uid + "-gloss)"} />
      </g>
    </svg>
  );
}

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

function PhotoCard({
  art,
  failed,
  eager = false,
}: {
  art: Exclude<Artwork, { kind: "svg" }>;
  failed: () => void;
  eager?: boolean;
}) {
  const image = (
    // Plain img keeps the standalone HTML build free of the Next image server.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={art.src}
      alt={art.alt}
      draggable={false}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={failed}
    />
  );
  const shape = art.landscape ? " landscape" : "";
  return <div className={"playerCard photo" + shape}>{image}</div>;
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
        photo and {n(variants.simulated)} show the photo of the player&apos;s
        base card.
        {base.svg + variants.svg > 0 &&
          ` The other ${n(base.svg + variants.svg)} cards use our original design.`}
      </p>
    </div>
  );
}

export function PlayerCard({ box, card, eager = false }: { box: Box; card: Card; eager?: boolean }) {
  const [failedSrc, fail] = useState<string | null>(null);
  const art = artworkFor(box)(card);
  if (art.kind === "svg" || art.src === failedSrc)
    return <OriginalCard box={box} card={card} />;
  return <PhotoCard key={art.src} art={art} eager={eager} failed={() => fail(art.src)} />;
}

/** Atmospheric stadium / gridiron / court / rink backdrop inside the card window. */
function ArenaBackdrop({
  sport,
  primary,
  secondary,
  vintage,
  uid,
}: {
  sport: Sport;
  primary: string;
  secondary: string;
  vintage?: boolean;
  uid: string;
}) {
  if (vintage) {
    return (
      <g>
        <rect x="18" y="18" width="214" height="232" fill={"url(#" + uid + "-sky)"} />
        <ellipse cx="125" cy="235" rx="125" ry="44" fill="#c9b183" opacity="0.55" />
        <path
          d="M18 195 Q125 162 232 195 L232 250 L18 250 Z"
          fill="#8f7a53"
          opacity="0.22"
        />
      </g>
    );
  }
  return (
    <g>
      <rect x="14" y="14" width="222" height="248" fill={"url(#" + uid + "-sky)"} />
      {/* Stadium floodlight beams */}
      <polygon
        points="42,14 96,190 14,190"
        fill="#ffffff"
        opacity="0.09"
      />
      <polygon
        points="208,14 236,190 154,190"
        fill="#ffffff"
        opacity="0.09"
      />
      {/* Light towers / arena lamps */}
      <circle cx="44" cy="34" r="14" fill="#ffffff" opacity="0.16" />
      <circle cx="206" cy="34" r="14" fill="#ffffff" opacity="0.16" />
      <circle cx="44" cy="34" r="4" fill="#fffdf0" opacity="0.65" />
      <circle cx="206" cy="34" r="4" fill="#fffdf0" opacity="0.65" />

      {sport === "baseball" && (
        <>
          {/* Outfield stadium upper deck silhouette */}
          <path
            d="M14 176 Q125 152 236 176 L236 250 L14 250 Z"
            fill={primary}
            opacity="0.32"
          />
          <path
            d="M14 196 Q125 178 236 196"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.2"
            opacity="0.28"
          />
          {/* Diamond grass glow */}
          <path
            d="M14 214 Q125 196 236 214 L236 262 L14 262 Z"
            fill="#1f6e43"
            opacity="0.45"
          />
        </>
      )}
      {sport === "football" && (
        <>
          {/* Gridiron yard lines */}
          <path
            d="M14 190 L236 190 M14 212 L236 212 M14 234 L236 234"
            stroke="#ffffff"
            strokeWidth="1.2"
            opacity="0.22"
          />
          <path
            d="M55 178 L25 256 M125 178 L125 256 M195 178 L225 256"
            stroke="#ffffff"
            strokeWidth="1"
            opacity="0.16"
          />
          <path
            d="M14 184 L236 184 L236 260 L14 260 Z"
            fill="#155e3b"
            opacity="0.36"
          />
        </>
      )}
      {sport === "basketball" && (
        <>
          {/* Hardwood court & 3-point arc */}
          <path
            d="M14 188 L236 188 L236 260 L14 260 Z"
            fill="#b46a2a"
            opacity="0.38"
          />
          <path
            d="M42 256 Q125 170 208 256"
            fill="none"
            stroke={secondary}
            strokeWidth="2.2"
            opacity="0.45"
          />
        </>
      )}
      {sport === "hockey" && (
        <>
          {/* Ice rink surface & goal/blue lines */}
          <path
            d="M14 184 L236 184 L236 260 L14 260 Z"
            fill="#e0f2fe"
            opacity="0.32"
          />
          <line
            x1="14"
            y1="205"
            x2="236"
            y2="205"
            stroke="#2563eb"
            strokeWidth="2.5"
            opacity="0.45"
          />
          <line
            x1="14"
            y1="226"
            x2="236"
            y2="226"
            stroke="#dc2626"
            strokeWidth="2"
            opacity="0.48"
          />
        </>
      )}
    </g>
  );
}

/** Crisp illustrated team-colored athletic jersey focal art for named cards. */
function JerseyFocal({
  primary,
  secondary,
  jerseyNum,
  sport,
  vintage,
  uid,
}: {
  primary: string;
  secondary: string;
  jerseyNum: string;
  sport: Sport;
  vintage?: boolean;
  uid: string;
}) {
  const displayNum = jerseyNum.replace(/[^0-9]/g, "").slice(-2) || "26";
  return (
    <g transform="translate(125 138)">
      {/* Subtle radiant halo behind player/jersey */}
      <circle
        cx="0"
        cy="-4"
        r="64"
        fill={vintage ? "#fff7e6" : secondary}
        opacity={vintage ? "0.35" : "0.18"}
      />
      {/* Stylized athletic head & cap/helmet silhouette */}
      <circle
        cx="0"
        cy="-56"
        r="19"
        fill={vintage ? "#5c4028" : "#1e293b"}
        opacity="0.88"
      />
      {sport === "baseball" && (
        <path
          d="M-20 -61 Q0 -79 20 -61 L27 -58 Q8 -61 -20 -59 Z"
          fill={primary}
          stroke={secondary}
          strokeWidth="1.4"
        />
      )}
      {sport === "football" && (
        <>
          <path
            d="M-21 -56 Q-21 -78 0 -78 Q21 -78 21 -56 L18 -46 L-18 -46 Z"
            fill={primary}
            stroke={secondary}
            strokeWidth="1.6"
          />
          <path
            d="M-14 -48 H14 M-11 -43 H11"
            stroke="#e2e8f0"
            strokeWidth="1.8"
          />
        </>
      )}
      {/* Jersey torso & sleeves */}
      <path
        d="M-22 -34 L-58 -14 L-45 18 L-31 12 L-34 74 L34 74 L31 12 L45 18 L58 -14 L22 -34 Q0 -20 -22 -34 Z"
        fill={"url(#" + uid + "-jersey)"}
        stroke={vintage ? "#5c3b1e" : "#ffffffcc"}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Shoulder / collar piping */}
      <path
        d="M-22 -34 Q0 -18 22 -34"
        fill="none"
        stroke={secondary}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M-54 -4 L-42 12 M54 -4 L42 12"
        stroke={secondary}
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Subtle jersey pinstripes */}
      <g stroke="#ffffff" strokeWidth="0.9" opacity="0.16">
        <line x1="-20" y1="-26" x2="-20" y2="72" />
        <line x1="-10" y1="-22" x2="-10" y2="72" />
        <line x1="0" y1="-20" x2="0" y2="72" />
        <line x1="10" y1="-22" x2="10" y2="72" />
        <line x1="20" y1="-26" x2="20" y2="72" />
      </g>
      {/* Jersey chest number */}
      <text
        x="0"
        y="32"
        textAnchor="middle"
        fontFamily="Barlow Condensed, sans-serif"
        fontWeight="800"
        fontSize="40"
        fill="#ffffff"
        stroke={secondary}
        strokeWidth="2.5"
        paintOrder="stroke"
        letterSpacing="-1"
      >
        {displayNum}
      </text>
    </g>
  );
}

/** Collector emblem centerpiece for generic-slot box cards (Prizm, Hoops, UD, etc.). */
function SlotCrestFocal({
  sport,
  t,
  uid,
}: {
  sport: Sport;
  t: BoxTheme;
  uid: string;
}) {
  return (
    <g transform="translate(125 130)">
      {/* Radiant refractor light rays */}
      <g opacity="0.22" fill={t.accent2}>
        {Array.from({ length: 8 }, (_, i) => (
          <polygon
            key={i}
            points="0,0 -10,-82 10,-82"
            transform={"rotate(" + i * 45 + ")"}
          />
        ))}
      </g>
      <circle
        r="58"
        fill={t.light ? "#52321d" : t.bg3}
        stroke={t.trim}
        strokeWidth="3"
      />
      <circle r="50" fill={"url(#" + uid + "-ball)"} />
      <g transform="scale(0.84) rotate(18)">
        <Emblem sport={sport} stroke={t.emblemStroke} />
      </g>
    </g>
  );
}

function OriginalCard({ box, card }: { box: Box; card: Card }) {
  const t = themeFor(box);
  const category = box.groupOf(card.parallel) ?? "Base";
  const team = cardTeam(box, card);
  const tp = teamPalette(team, t);
  const uid =
    "cd-" +
    (box.id + "-" + card.id).replace(/[^a-z0-9]/gi, "").slice(0, 28) +
    "-" +
    (hashStr(box.id + card.id + card.parallel) % 9999);

  const parallelTint = tints.find(([re]) => re.test(card.parallel))?.[1];
  const isAuto = /auto/i.test(card.parallel);
  const isRelic = /relic|material|swatch/i.test(card.parallel);
  const isYoungGuns = /young guns/i.test(card.parallel);
  const isWood = /heavy lumber/i.test(card.parallel);
  const isAces = /all aces|all kings/i.test(card.parallel);
  const isRookie =
    /rookie|rc|young guns|prospect/i.test(card.subset) ||
    /rookie|young guns/i.test(card.parallel);
  const isFoil =
    category === "Parallel" ||
    category === "Hit" ||
    /refractor|prizm|rainbow|foil|outburst|pixel|gold|silver|aces|kings/i.test(
      card.parallel,
    );
  const serial = serialStamp(card);

  // Determine outer border color for cohesive collector look
  const outerBorder = isWood
    ? "#a47148"
    : parallelTint
      ? parallelTint
      : t.arch === "vintage"
        ? "#efe2c4"
        : t.arch === "chrome" || t.arch === "prizm" || t.arch === "hockey"
          ? "#dce6f2"
          : "#faf8f2";

  const framePrimary = parallelTint ?? tp.primary;
  const frameSecondary = parallelTint ? t.accent2 : tp.secondary;

  // Player name sizing to fit cleanly inside 214px nameplate
  const rawName = card.player
    .replace(/^Generic\s+/i, "")
    .replace(/\s+slot$/i, "");
  const displayName =
    rawName.length > 26 ? rawName.slice(0, 25).trimEnd() + "…" : rawName;
  const nameFontSize =
    displayName.length > 22
      ? 14
      : displayName.length > 16
        ? 17
        : displayName.length > 12
          ? 20
          : 23;

  const badgeLabel =
    card.parallel === unresolved
      ? "UNRESOLVED HIT"
      : isYoungGuns
        ? "YOUNG GUNS"
        : card.parallel.toUpperCase();

  const isGoldInk = /gold|black|red/i.test(card.parallel);

  return (
    <div
      className={
        "playerCard official svgCard " +
        category +
        (card.parallel === "Gold" ? " Gold" : "") +
        (isFoil ? " foilCard" : "")
      }
    >
      <svg
        className="cardSvg"
        viewBox="0 0 250 350"
        role="img"
        aria-label={card.player + " · " + card.parallel}
      >
        <defs>
          {/* Outer foil / cardstock border gradient */}
          <linearGradient id={uid + "-border"} x1="0" y1="0" x2="1" y2="1">
            {isFoil ? (
              <>
                <stop offset="0%" stopColor={outerBorder} />
                <stop offset="30%" stopColor="#ffffff" />
                <stop offset="55%" stopColor={frameSecondary} />
                <stop offset="80%" stopColor="#e2e8f0" />
                <stop offset="100%" stopColor={outerBorder} />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor={outerBorder} />
                <stop offset="100%" stopColor={t.arch === "vintage" ? "#dcc598" : "#ebe6da"} />
              </>
            )}
          </linearGradient>

          {/* Atmospheric art window sky gradient */}
          <linearGradient id={uid + "-sky"} x1="0" y1="0" x2="0" y2="1">
            {t.arch === "vintage" ? (
              <>
                <stop offset="0%" stopColor="#d9c6a3" />
                <stop offset="55%" stopColor="#f3e7ce" />
                <stop offset="100%" stopColor="#ccb384" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor={framePrimary} />
                <stop offset="55%" stopColor={t.bg2} />
                <stop offset="100%" stopColor={t.bg3} />
              </>
            )}
          </linearGradient>

          {/* Jersey gradient */}
          <linearGradient id={uid + "-jersey"} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={tp.primary} />
            <stop offset="65%" stopColor={tp.primary} />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>

          {/* Emblem ball gradient */}
          <radialGradient id={uid + "-ball"} cx=".38" cy=".28" r=".72">
            <stop stopColor={t.ball1} />
            <stop offset=".78" stopColor={t.ball2} />
            <stop offset="1" stopColor={t.ball3} />
          </radialGradient>

          {/* Prismatic diagonal foil shimmer */}
          <linearGradient id={uid + "-foil"} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="28%" stopColor="#38bdf8" stopOpacity="0.16" />
            <stop offset="46%" stopColor="#ffffff" stopOpacity="0.34" />
            <stop offset="62%" stopColor="#f472b6" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          {/* Relic fabric weave pattern */}
          <pattern
            id={uid + "-weave"}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
          >
            <rect width="6" height="6" fill={tp.primary} />
            <path d="M0 3H6M3 0V6" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1" />
          </pattern>

          <clipPath id={uid + "-window"}>
            {t.arch === "vintage" ? (
              <rect x="20" y="20" width="210" height="236" rx="8" />
            ) : (
              <rect x="14" y="14" width="222" height="248" rx="6" />
            )}
          </clipPath>
        </defs>

        {/* 1. Outer trading card border */}
        <rect
          x="0"
          y="0"
          width="250"
          height="350"
          rx="11"
          fill={"url(#" + uid + "-border)"}
        />

        {/* Subtle woodgrain lines for Heavy Lumber */}
        {isWood && (
          <g stroke="#6f4518" strokeOpacity="0.25" strokeWidth="1.5">
            {[16, 44, 78, 120, 165, 210, 255, 295, 330].map((y) => (
              <path key={y} d={`M0 ${y} Q125 ${y - 6} 250 ${y + 4}`} fill="none" />
            ))}
          </g>
        )}

        {/* 2. Inner art window & atmospheric backdrop */}
        <g clipPath={"url(#" + uid + "-window)"}>
          <ArenaBackdrop
            sport={box.sport}
            primary={framePrimary}
            secondary={frameSecondary}
            vintage={t.arch === "vintage"}
            uid={uid}
          />

          {/* Focal art: illustrated jersey for named players, sport crest for generic slots */}
          {box.genericCards ? (
            <SlotCrestFocal sport={box.sport} t={t} uid={uid} />
          ) : (
            <JerseyFocal
              primary={tp.primary}
              secondary={tp.secondary}
              jerseyNum={card.number}
              sport={box.sport}
              vintage={t.arch === "vintage"}
              uid={uid}
            />
          )}

          {/* Memorabilia relic swatch window */}
          {isRelic && (
            <g transform="translate(154 156)">
              <rect
                x="0"
                y="0"
                width="68"
                height="52"
                rx="5"
                fill="#ffffff"
                stroke={frameSecondary}
                strokeWidth="2"
              />
              <rect
                x="5"
                y="5"
                width="58"
                height="42"
                rx="3"
                fill={"url(#" + uid + "-weave)"}
              />
              {/* Multi-color jersey patch stripe */}
              <polygon points="5,35 63,16 63,28 5,47" fill={tp.secondary} opacity="0.92" />
              <polygon points="5,42 63,23 63,27 5,46" fill="#ffffff" opacity="0.85" />
              <rect
                x="5"
                y="5"
                width="58"
                height="42"
                rx="3"
                fill="none"
                stroke="#ffffffaa"
                strokeWidth="1"
                strokeDasharray="3 2"
              />
            </g>
          )}

          {/* Autograph signing band with varied cursive ink stroke */}
          {isAuto && (
            <g transform="translate(24 196)">
              <rect
                x="0"
                y="0"
                width="202"
                height="40"
                rx="4"
                fill={isGoldInk ? "#111827eb" : "#fffdf7f2"}
                stroke={isGoldInk ? "#fbbf24" : framePrimary}
                strokeWidth="1.5"
              />
              <path
                d={signaturePath(card.player + card.id)}
                fill="none"
                stroke={isGoldInk ? "#fbbf24" : "#123482"}
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                transform="translate(26 4)"
              />
              <text
                x="101"
                y="36"
                textAnchor="middle"
                fontFamily="Inter Variable, sans-serif"
                fontWeight="700"
                fontSize="6.2"
                letterSpacing="1.2"
                fill={isGoldInk ? "#fde68a" : "#475569"}
              >
                CERTIFIED AUTOGRAPH ISSUE
              </text>
            </g>
          )}

          {/* Foil / chrome holographic diagonal sheen */}
          {(isFoil || t.arch === "chrome" || t.arch === "prizm") && (
            <rect
              x="14"
              y="14"
              width="222"
              height="248"
              fill={"url(#" + uid + "-foil)"}
            />
          )}
        </g>

        {/* 3. Product-specific geometric border architecture */}
        {t.arch === "prizm" && (
          <g fill="none" stroke={frameSecondary} strokeWidth="2.4">
            <polygon points="10,10 54,10 10,54" fill={t.accent} opacity="0.88" stroke="none" />
            <polygon points="240,10 196,10 240,54" fill={t.accent2} opacity="0.88" stroke="none" />
            <polygon points="10,264 46,264 10,228" fill={t.accent2} opacity="0.72" stroke="none" />
            <polygon points="240,264 204,264 240,228" fill={t.accent} opacity="0.72" stroke="none" />
            <rect x="14" y="14" width="222" height="248" rx="4" stroke="#ffffffcc" strokeWidth="1.6" />
          </g>
        )}

        {t.arch === "vintage" && (
          <g fill="none">
            <rect x="9" y="9" width="232" height="332" rx="8" stroke="#7c5321" strokeWidth="2.2" />
            <rect x="14" y="14" width="222" height="322" rx="5" stroke="#9e2a2b" strokeWidth="1" strokeDasharray="4 2.5" />
            <rect x="20" y="20" width="210" height="236" rx="8" stroke="#7c5321" strokeWidth="1.8" />
          </g>
        )}

        {t.arch === "hockey" && (
          <g>
            <rect x="14" y="14" width="222" height="248" rx="6" fill="none" stroke="#bae6fd" strokeWidth="2" />
            <polygon points="14,230 236,204 236,222 14,248" fill={t.accent} opacity="0.92" />
            <polygon points="14,248 236,222 236,230 14,256" fill="#ffffff" opacity="0.9" />
          </g>
        )}

        {t.arch === "hoops" && (
          <g>
            <rect x="14" y="14" width="222" height="248" rx="6" fill="none" stroke={t.accent} strokeWidth="2.2" />
            <rect x="18" y="238" width="12" height="12" fill={t.accent2} />
            <rect x="33" y="244" width="8" height="8" fill={t.accent} />
            <rect x="220" y="238" width="12" height="12" fill={t.accent} />
          </g>
        )}

        {(t.arch === "flagship" || t.arch === "chrome") && (
          <rect
            x="14"
            y="14"
            width="222"
            height="248"
            rx="6"
            fill="none"
            stroke={t.arch === "chrome" ? "#ffffffcc" : framePrimary}
            strokeWidth={t.arch === "chrome" ? "2" : "2.5"}
          />
        )}

        {/* All Aces playing-card corner pip accent */}
        {isAces && (
          <text
            x="30"
            y="246"
            fontSize="24"
            fill="#fbbf24"
            fontFamily="Georgia, serif"
          >
            ♠
          </text>
        )}

        {/* 4. Top corner badges (Team/Card# + Year Crest + RC Shield + Serial Stamp) */}
        <g>
          {/* Top-left pennant */}
          {(() => {
            const topLeftText = box.genericCards
              ? box.brand.toUpperCase()
              : tp.abbr + " #" + card.number;
            const w = Math.max(62, Math.min(118, topLeftText.length * 7.2 + 16));
            return (
              <>
                <rect
                  x="18"
                  y="19"
                  width={w}
                  height="22"
                  rx="4"
                  fill={t.arch === "vintage" ? "#362012" : framePrimary}
                  stroke="#ffffffcc"
                  strokeWidth="1"
                />
                <text
                  x={18 + w / 2}
                  y="34"
                  textAnchor="middle"
                  fontFamily="Roboto Mono Variable, monospace"
                  fontWeight="700"
                  fontSize={topLeftText.length > 10 ? "9.5" : "11"}
                  fill="#ffffff"
                >
                  {topLeftText}
                </text>
              </>
            );
          })()}

          {/* Top-right year/set crest */}
          <rect
            x="174"
            y="19"
            width="58"
            height="22"
            rx="4"
            fill={t.arch === "vintage" ? "#9e2a2b" : frameSecondary}
            stroke="#ffffffcc"
            strokeWidth="1"
          />
          <text
            x="203"
            y="34"
            textAnchor="middle"
            fontFamily="Barlow Condensed, sans-serif"
            fontWeight="800"
            fontSize="12"
            letterSpacing="0.8"
            fill="#ffffff"
          >
            {box.artwork.cardLabel}
          </text>

          {/* Rookie Shield Badge */}
          {isRookie && (
            <g transform="translate(18 47)">
              <path
                d="M0 3 L16 0 L32 3 L30 22 L16 30 L2 22 Z"
                fill="#dc2626"
                stroke="#fde68a"
                strokeWidth="1.6"
              />
              <text
                x="16"
                y="19"
                textAnchor="middle"
                fontFamily="Barlow Condensed, sans-serif"
                fontWeight="800"
                fontSize="14"
                fill="#ffffff"
              >
                RC
              </text>
            </g>
          )}

          {/* Gold/Silver Foil Serial Stamp */}
          {serial && (
            <g transform="translate(162 48)">
              <rect
                x="0"
                y="0"
                width="70"
                height="18"
                rx="3"
                fill="#0f172ad9"
                stroke="#fbbf24"
                strokeWidth="1"
              />
              <text
                x="35"
                y="12.5"
                textAnchor="middle"
                fontFamily="Roboto Mono Variable, monospace"
                fontWeight="700"
                fontSize="9.5"
                fill="#fde68a"
              >
                {serial}
              </text>
            </g>
          )}
        </g>

        {/* 5. Lower-third Nameplate Banner */}
        <g transform="translate(14 266)">
          <rect
            x="0"
            y="0"
            width="222"
            height="70"
            rx="6"
            fill={t.arch === "vintage" ? "#362012" : framePrimary}
            stroke={t.arch === "vintage" ? "#b07d2b" : frameSecondary}
            strokeWidth="2"
          />
          {/* Accent top bar on nameplate */}
          <rect
            x="2"
            y="2"
            width="218"
            height="5"
            rx="2"
            fill={t.arch === "vintage" ? "#b07d2b" : frameSecondary}
          />
          {/* Player / slot name */}
          <text
            x="111"
            y="30"
            textAnchor="middle"
            fontFamily="Barlow Condensed, sans-serif"
            fontWeight="800"
            fontSize={nameFontSize}
            fill="#ffffff"
            letterSpacing="0.3"
          >
            {displayName.toUpperCase()}
          </text>
          {/* Team or set subtitle */}
          <text
            x="111"
            y="45"
            textAnchor="middle"
            fontFamily="Inter Variable, sans-serif"
            fontWeight="600"
            fontSize="9.5"
            fill={t.arch === "vintage" ? "#f3e5c8" : "#dbeafe"}
          >
            {(team || box.setName).slice(0, 32)}
          </text>
          {/* Parallel / subset pill */}
          <rect
            x="26"
            y="51"
            width="170"
            height="15"
            rx="7.5"
            fill={isFoil || isAuto || isRelic ? frameSecondary : "#0000004d"}
          />
          <text
            x="111"
            y="61.5"
            textAnchor="middle"
            fontFamily="Barlow Condensed, sans-serif"
            fontWeight="700"
            fontSize="10"
            letterSpacing="1.1"
            fill="#ffffff"
          >
            {badgeLabel.slice(0, 26)}
          </text>
        </g>
      </svg>
    </div>
  );
}
