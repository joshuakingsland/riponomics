import { useId, useMemo, useState } from "react";
import { cardTeam, type Box, type Card, type Sport } from "./boxes";
import {
  type Artwork,
  artworkCoverage,
  artworkFor,
  artworkSrc,
  variantKind,
} from "./artworkLookup";
import { cardTypeWithRun, cardTypeName, printRun } from "./cardType";

type PatternKind =
  | "stadium"
  | "heritage"
  | "spectrum"
  | "prospect"
  | "dynasty"
  | "gridiron"
  | "treasures"
  | "draft"
  | "facets"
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
    banner: "YOUNG GUNS · HOBBY",
  },
  "2025-26-panini-prizm-basketball-hobby": {
    bg1: "#351078",
    bg2: "#194da2",
    bg3: "#140933",
    accent: "#ff883a",
    accent2: "#62ffff",
    ink: "#ffffff",
    trim: "#aefaff",
    ball1: "#ffd694",
    ball2: "#ef7532",
    ball3: "#863218",
    emblemStroke: "#341326",
    pattern: "facets",
    banner: "PRIZM · HARDWOOD",
  },
  "2025-bowman-draft-baseball-hobby": {
    bg1: "#833316",
    bg2: "#512319",
    bg3: "#210e13",
    accent: "#ffb548",
    accent2: "#f46731",
    ink: "#fff6dd",
    trim: "#ffcd74",
    ball1: "#ffffff",
    ball2: "#f4dfbf",
    ball3: "#b97c59",
    emblemStroke: "#9c2820",
    pattern: "draft",
    banner: "BOWMAN · DRAFT CLASS",
  },
  "2025-panini-national-treasures-football-hobby": {
    bg1: "#152845",
    bg2: "#091225",
    bg3: "#03050c",
    accent: "#f4c876",
    accent2: "#bb8534",
    ink: "#fff6df",
    trim: "#e6bd71",
    ball1: "#fff8dc",
    ball2: "#dba854",
    ball3: "#77501e",
    emblemStroke: "#392410",
    pattern: "treasures",
    banner: "NATIONAL TREASURES",
  },
  "2025-topps-chrome-football-hobby": {
    bg1: "#075154",
    bg2: "#093636",
    bg3: "#02141b",
    accent: "#c7ff38",
    accent2: "#28e6ba",
    ink: "#f2ffff",
    trim: "#b9ffca",
    ball1: "#ffffff",
    ball2: "#99e8d5",
    ball3: "#36857d",
    emblemStroke: "#083231",
    pattern: "gridiron",
    banner: "CHROME · GRIDIRON",
  },
  "2025-topps-dynasty-baseball-hobby": {
    bg1: "#390f21",
    bg2: "#601127",
    bg3: "#100810",
    accent: "#e4ae50",
    accent2: "#fce9ac",
    ink: "#fff1ce",
    trim: "#f4cd82",
    ball1: "#fff8dc",
    ball2: "#efcc89",
    ball3: "#aa6e38",
    emblemStroke: "#651433",
    pattern: "dynasty",
    banner: "TOPPS · DYNASTY",
  },
  "2026-bowman-baseball-hobby": {
    bg1: "#144491",
    bg2: "#122e68",
    bg3: "#091733",
    accent: "#ff525c",
    accent2: "#ffffff",
    ink: "#ffffff",
    trim: "#ffded8",
    ball1: "#ffffff",
    ball2: "#e2edff",
    ball3: "#99aed3",
    emblemStroke: "#cb2534",
    pattern: "prospect",
    banner: "BOWMAN · PROSPECTS",
  },
  "2026-topps-chrome-baseball-hobby": {
    bg1: "#075088",
    bg2: "#252567",
    bg3: "#090b2a",
    accent: "#ff528e",
    accent2: "#5dfaff",
    ink: "#ffffff",
    trim: "#c0faff",
    ball1: "#ffffff",
    ball2: "#bceaff",
    ball3: "#8675bc",
    emblemStroke: "#a01857",
    pattern: "spectrum",
    banner: "CHROME · DIAMOND",
  },
  "2026-topps-heritage-baseball-hobby": {
    bg1: "#eed4a1",
    bg2: "#faefce",
    bg3: "#d7b47c",
    accent: "#a3311b",
    accent2: "#306054",
    ink: "#382415",
    trim: "#724126",
    ball1: "#fffbe2",
    ball2: "#ebcd96",
    ball3: "#b67c4a",
    emblemStroke: "#a73729",
    pattern: "heritage",
    banner: "TOPPS · HERITAGE",
    light: true,
  },
  "2026-topps-stadium-club-football-hobby": {
    bg1: "#233341",
    bg2: "#305769",
    bg3: "#080d17",
    accent: "#ff5231",
    accent2: "#ffc886",
    ink: "#ffffff",
    trim: "#ffe9cb",
    ball1: "#fff5dd",
    ball2: "#c27642",
    ball3: "#693627",
    emblemStroke: "#361919",
    pattern: "stadium",
    banner: "STADIUM CLUB · FOOTBALL",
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
    banner: "PENNANT LEAGUE · DEMO",
  },
};

export function hasPackTheme(boxId: string): boolean {
  return Object.hasOwn(themes, boxId);
}

function themeFor(box: Box): BoxTheme {
  return hasPackTheme(box.id)
    ? themes[box.id]
    : themes["2026-topps-series-1-baseball-hobby"];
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
  if (t.pattern === "dynasty" || t.pattern === "treasures") {
    const ornate = t.pattern === "dynasty";
    return (
      <g fill="none" stroke={t.trim}>
        <rect
          x="11"
          y="31"
          width="238"
          height="318"
          rx={ornate ? 18 : 2}
          strokeWidth="2"
        />
        <rect
          x="16"
          y="36"
          width="228"
          height="308"
          rx={ornate ? 13 : 0}
          strokeWidth=".7"
        />
        {[0, 1, 2, 3].map((corner) => (
          <g
            key={corner}
            transform={`translate(130 190) scale(${corner % 2 ? -1 : 1} ${corner > 1 ? -1 : 1}) translate(-114 -154)`}
          >
            <path
              d={
                ornate
                  ? "M0 78Q30 40 8 30C-4 24 10 13 12 25Q28 50 37 24Q16 29 12 8"
                  : "M0 90L9 81V24L0 15M0 64L16 48L0 32M0 55L7 48L0 41"
              }
            />
          </g>
        ))}
      </g>
    );
  }
  if (t.pattern === "stadium") {
    return (
      <>
        <radialGradient id={id + "-lens"} cy=".41" r=".62">
          <stop stopColor="#fff" stopOpacity=".22" />
          <stop offset="1" stopOpacity=".76" />
        </radialGradient>
        <path
          fill={t.accent2}
          opacity=".24"
          d="M0 84Q120 110 260 38V105Q130 128 0 84"
        />
        <path fill="#fff" opacity=".17" d="M0 193L260 72V93Z" />
        <rect width="260" height="380" fill={`url(#${id}-lens)`} />
      </>
    );
  }
  if (t.pattern === "heritage" || t.pattern === "facets") {
    const linen = t.pattern === "heritage";
    const size = linen ? 5 : 44;
    return (
      <>
        <pattern
          id={id + "-tile"}
          width={size}
          height={size}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={linen ? "M1 0V5M4 2V4" : "M0 0L44 22L0 44Z"}
            stroke={t.trim}
            fill={t.accent}
          />
          <path
            d={linen ? "M0 2H5" : "M0 0L22 44L44 22Z"}
            stroke={t.accent2}
            fill={t.accent2}
          />
        </pattern>
        <rect
          width="260"
          height="380"
          fill={`url(#${id}-tile)`}
          opacity=".18"
        />
      </>
    );
  }
  if (
    t.pattern === "spectrum" ||
    t.pattern === "gridiron" ||
    t.pattern === "prospect" ||
    t.pattern === "draft"
  ) {
    const paths = {
      spectrum: "M-80 230L340 -10",
      gridiron: "M-40 90L130 170L300 90",
      prospect: "M130 44L238 150L130 256L22 150Z",
      draft: "M-20 260L70 110H190L280 260",
    };
    const path = paths[t.pattern];
    return (
      <g fill="none" opacity=".45">
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            d={path}
            transform={
              t.pattern === "prospect"
                ? `translate(130 150) scale(${1 + i * 0.14}) translate(-130 -150)`
                : `translate(0 ${i * 29})`
            }
            stroke={[t.accent, t.trim, t.accent2][i % 3]}
            strokeWidth={i % 2 ? 2 : 11}
          />
        ))}
      </g>
    );
  }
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

export function boxPhotoSrc(box: Box): string | null {
  const photo = box.artwork.samples.find((s) => s.id === "box");
  return photo ? artworkSrc(photo, box.artwork.path) : null;
}

export type RipArt =
  | { kind: "photo"; src: string; photo: "pack" | "box" }
  | { kind: "illustrated" };

const ripPhotos = new Map<string, "pack" | "box">([
  ["2025-26-panini-prizm-basketball-hobby", "pack"],
  ["2025-bowman-draft-baseball-hobby", "pack"],
  ["2025-panini-national-treasures-football-hobby", "box"],
  ["2025-panini-prizm-football-hobby", "pack"],
  ["2025-topps-chrome-football-hobby", "pack"],
  ["2025-topps-dynasty-baseball-hobby", "box"],
  ["2026-27-topps-hoops-basketball-hobby", "pack"],
  ["2026-27-upper-deck-series-1-hockey-hobby", "pack"],
  ["2026-bowman-baseball-hobby", "pack"],
  ["2026-bowman-chrome-baseball-hobby", "pack"],
  ["2026-bowman-football-hobby", "pack"],
  ["2026-topps-allen-ginter-baseball-hobby", "pack"],
  ["2026-topps-chrome-baseball-hobby", "pack"],
  ["2026-topps-chrome-football-hobby", "pack"],
  ["2026-topps-chrome-update-baseball-hobby", "pack"],
  ["2026-topps-heritage-baseball-hobby", "pack"],
  ["2026-topps-series-1-baseball-hobby", "pack"],
  ["2026-topps-series-2-baseball-hobby", "pack"],
  ["2026-topps-stadium-club-football-hobby", "pack"],
  ["2026-topps-update-baseball-hobby-jumbo", "pack"],
]);

/** Real product artwork for the pack-tear animation. Illustrated only for the demo box. */
export function ripArtFor(box: Box): RipArt {
  if (box.id === "pennant-league-demo") return { kind: "illustrated" };

  const photo = ripPhotos.get(box.id);
  if (photo) return { kind: "photo", src: `/pack-art/${box.id}.webp`, photo };

  const src = boxPhotoSrc(box);
  return src ? { kind: "photo", src, photo: "box" } : { kind: "illustrated" };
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
      <b>{shortSetName(box)}</b> <small>{box.year}</small>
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
      <span
        className={(className + " boxThumbFallback").trim()}
        data-mark={shortSetName(box)
          .split(" ")
          .map((word) => word[0])
          .join("")
          .slice(0, 3)}
        aria-hidden
      >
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
  return <IllustratedPack box={box} />;
}

export function FoilPack({
  box,
  uidSuffix = "",
}: {
  box: Box;
  uidSuffix?: string;
}) {
  const instance = useId().replace(/[^a-z0-9_-]/gi, "");
  return (
    <IllustratedPack
      box={box}
      suffix={`-foil-${uidSuffix.replace(/[^a-z0-9_-]/gi, "")}-${instance}`}
    />
  );
}

function IllustratedPack({ box, suffix = "" }: { box: Box; suffix?: string }) {
  const { title, subtitle } = box.artwork.wrapper;
  const t = themeFor(box);
  const uid = "pk-" + box.id.replace(/[^a-z0-9]/gi, "") + suffix;
  const crimp = (y: number) => (
    <g>
      <rect y={y} width="260" height="26" fill={`url(#${uid}-crimp)`} />
      <rect y={y} width="260" height="26" fill={`url(#${uid}-edge)`} />
    </g>
  );
  const strokeInk = t.light ? "#f8eed7" : t.bg3;
  const body = (
    <g
      clipPath={"url(#" + uid + "-wrap)"}
      fill={t.ink}
      fontFamily="Bitter, Georgia, serif"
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
        fontSize="9.5"
        textLength="160"
        lengthAdjust="spacingAndGlyphs"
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
          fontWeight="900"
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
          fontWeight="900"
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
        {box.cardsPerPack} TRADING {box.cardsPerPack === 1 ? "CARD" : "CARDS"}
      </text>
      {!suffix && crimp(0)}
      {crimp(354)}
      <path
        fill="#fff"
        opacity=".14"
        d="M2 28L51 38L12 35L25 90ZM224 25L260 29L248 67L246 34ZM257 353L223 351L253 344L238 290ZM3 335L23 296L11 340L56 353L6 350Z"
      />
      <rect width="260" height="380" fill={"url(#" + uid + "-gloss)"} />
    </g>
  );
  return (
    <svg
      className={suffix ? "packet foilPack" : "packet"}
      overflow={suffix ? "visible" : undefined}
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
        {suffix && (
          <clipPath id={uid + "-lower"}>
            <rect y="26" width="260" height="354" />
          </clipPath>
        )}
        <clipPath id={uid + "-wrap"}>
          <path d="M1 0H259V22L256 37L259 122L257 202L259 345L258 351L260 380H0L2 355L0 346L3 230L1 109L4 28Z" />
        </clipPath>
        <radialGradient id={uid + "-ball"} cx=".38" cy=".26" r=".72">
          <stop stopColor={t.ball1} />
          <stop offset=".78" stopColor={t.ball2} />
          <stop offset="1" stopColor={t.ball3} />
        </radialGradient>
      </defs>
      {suffix && (
        <g className="foilPackTop" clipPath={`url(#${uid}-wrap)`}>
          <rect width="260" height="26" fill={t.bg1} />
          {crimp(0)}
          <rect width="260" height="26" fill={`url(#${uid}-gloss)`} />
        </g>
      )}
      {suffix ? (
        <g className="foilPackBody" clipPath={`url(#${uid}-lower)`}>
          {body}
        </g>
      ) : (
        body
      )}
    </svg>
  );
}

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
          ` The other ${n(base.svg + variants.svg)} cards use a typographic placeholder.`}
      </p>
    </div>
  );
}

export function PlayerCard({
  box,
  card,
  eager = false,
}: {
  box: Box;
  card: Card;
  eager?: boolean;
}) {
  const [failedSrc, fail] = useState<string | null>(null);
  const art = artworkFor(box)(card);
  if (art.kind === "svg" || art.src === failedSrc)
    return <FillerCard box={box} card={card} />;
  return (
    <PhotoCard
      key={art.src}
      art={art}
      eager={eager}
      failed={() => fail(art.src)}
    />
  );
}

type FillerTone = "base" | "parallel" | "gold" | "insert" | "hit";

function fillerTone(box: Box, card: Card, serial: number | null): FillerTone {
  if (card.parallel === "Base") return "base";
  const group = box.groupOf(card.parallel);
  if (group === "Hit") return "hit";
  if (group === "Insert") return "insert";
  const kind =
    group === "Parallel"
      ? "parallel"
      : variantKind(card.parallel, box.rateIndex);
  if (kind === "parallel")
    return serial || /\bgold\b/i.test(card.parallel) ? "gold" : "parallel";
  return kind === "insert" ? "insert" : "hit";
}

/**
 * Type size of the name banner, as a percentage of the card's width. The longest
 * word has to fit on one line, and long names must leave room for the rest.
 */
function nameSize(player: string) {
  const longest = Math.max(...player.split(/[\s-]+/).map((w) => w.length));
  const cap = player.length > 34 ? 7.5 : player.length > 20 ? 9.5 : 12.5;
  return Math.max(6.5, Math.min(cap, 96 / longest));
}

/** Vintage card back for a card that has no photo. */
function FillerCard({ box, card }: { box: Box; card: Card }) {
  const serial = printRun(box, card);
  const team = cardTeam(box, card);
  return (
    <div
      className="playerCard fillerCard"
      data-tone={fillerTone(box, card, serial)}
      role="img"
      aria-label={`${card.player} · ${cardTypeWithRun(box, card)} (no photo)`}
    >
      <span className="fillerFace">
        <span className="fillerTop">
          <span>{box.artwork.cardLabel}</span>
          {!box.genericCards && (
            <span className="fillerNumber">#{card.number}</span>
          )}
        </span>
        <span className="fillerCenter">
          <span className="fillerBanner">
            <span
              className="fillerName"
              style={{ fontSize: nameSize(card.player) + "cqw" }}
            >
              {card.player}
            </span>
          </span>
          {team && <span className="fillerTeam">{team}</span>}
        </span>
        <span className="fillerCrest">
          <span>{box.year}</span>
        </span>
        <span className="fillerBottom">
          <span className="fillerLabel">{cardTypeName(card)}</span>
          {serial && <span className="fillerSerial">/{serial}</span>}
        </span>
      </span>
    </div>
  );
}
