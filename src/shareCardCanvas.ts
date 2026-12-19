// Draws one finished rip as a 1200x675 receipt, sized for a post on X.
import { cardTeam, unresolved, type Box, type Card } from "./boxes";
import { artworkFor, variantKind } from "./artworkLookup";
import { pct, usd } from "./Common";
import { roi } from "./pricing";
import type { RankedPull } from "./Results";
import type { Opening } from "./session";

export const SHARE_WIDTH = 1200;
export const SHARE_HEIGHT = 675;
const MARGIN = 48;
const MAX_PULLS = 4;

const color = {
  bg: "#0e0f12",
  card: "#14161b",
  ink: "#f4f4f0",
  muted: "#8a909c",
  rule: "rgba(255,255,255,0.12)",
  gain: "#34d399",
  loss: "#f87171",
  gold: "#e5b84b",
};
const family = {
  display: '"Barlow Condensed", Impact, sans-serif',
  body: '"Inter Variable", Inter, sans-serif',
  mono: '"Roboto Mono Variable", "Roboto Mono", monospace',
};
const font = (weight: number, size: number, kind: keyof typeof family) =>
  `${weight} ${size}px ${family[kind]}`;

export type ShareCardInput = {
  box: Box;
  opening: Opening;
  /** Every card in the opening, highest value first. */
  pulls: readonly RankedPull[];
};

/** The four scoreboard figures, counted the same way as the rip scoreboard. */
export function shareStats({ result: r }: Opening) {
  const known = r.missing < r.count;
  const profit = known ? r.net - r.spend : null;
  const ratio = profit === null ? null : roi(profit, r.spend);
  return {
    spent: usd(r.spend),
    pulled: known ? usd(r.gross) : "—",
    net: profit === null ? "—" : (profit > 0 ? "+" : "") + usd(profit),
    roi: ratio === null ? "—" : pct(ratio),
    profit: profit ?? 0,
  };
}

function printRun(box: Box, card: Card): number | null {
  const named = /\/ ?(\d+)$/.exec(card.parallel);
  return (
    card.serial ??
    (named
      ? Number(named[1])
      : card.parallel === "Gold"
        ? (box.artwork.goldSerial ?? null)
        : null)
  );
}
const variantName = (card: Card) =>
  card.parallel === unresolved
    ? "Unresolved hit"
    : card.parallel.replace(/ ?\/ ?\d+$/, "");
/** Parallel with its print run, such as "Gold /2026". */
export function shareVariant(box: Box, card: Card) {
  const run = printRun(box, card);
  return variantName(card) + (run ? " /" + run : "");
}

/** Accent of the typographic card. Follows the .fillerCard tones. */
function tone(box: Box, card: Card) {
  if (card.parallel === "Base") return "#3f4552";
  const group = box.groupOf(card.parallel);
  const kind =
    group === "Hit"
      ? "hit"
      : group === "Insert"
        ? "insert"
        : group === "Parallel"
          ? "parallel"
          : variantKind(card.parallel, box.rateIndex);
  if (kind === "insert") return "#4e8a87";
  if (kind !== "parallel") return "#b86b4b";
  return printRun(box, card) || /\bgold\b/i.test(card.parallel)
    ? "#c4a259"
    : "#7c93b8";
}

type Ctx = CanvasRenderingContext2D;

function ellipsize(ctx: Ctx, text: string, width: number) {
  if (ctx.measureText(text).width <= width) return text;
  const chars = [...text];
  while (chars.length && ctx.measureText(chars.join("") + "…").width > width)
    chars.pop();
  return chars.join("").trimEnd() + "…";
}
/** Wraps at spaces. The last allowed line takes whatever is left, shortened. */
function wrap(ctx: Ctx, text: string, width: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  while (words.length && lines.length < maxLines - 1) {
    let line = words.shift()!;
    while (
      words.length &&
      ctx.measureText(line + " " + words[0]).width <= width
    )
      line += " " + words.shift();
    lines.push(ellipsize(ctx, line, width));
  }
  if (words.length) lines.push(ellipsize(ctx, words.join(" "), width));
  return lines;
}
/** Sets the largest font up to `size` that fits `width`. */
function fit(
  ctx: Ctx,
  text: string,
  width: number,
  weight: number,
  size: number,
  kind: keyof typeof family,
  min = 14,
) {
  do ctx.font = font(weight, size, kind);
  while (ctx.measureText(text).width > width && --size >= min);
}
function write(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  fill: string,
  align: CanvasTextAlign = "left",
) {
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}
function rule(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color.rule;
  ctx.fillRect(x, y, w, h);
}

type Rect = { x: number; y: number; w: number; h: number };

function drawFiller(ctx: Ctx, box: Box, card: Card, { x, y, w, h }: Rect) {
  const accent = tone(box, card);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.clip();
  ctx.fillStyle = color.card;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = accent;
  ctx.fillRect(x, y, w, 4);
  ctx.restore();
  ctx.strokeStyle = color.rule;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 4);
  ctx.stroke();

  const pad = w * 0.08;
  const left = x + pad;
  const right = x + w - pad;
  const inner = w - 2 * pad;
  const small = Math.max(12, w * 0.068);

  const top = y + 4 + pad + small * 0.8;
  ctx.font = font(600, small, "display");
  const label = ellipsize(
    ctx,
    box.artwork.cardLabel.toUpperCase(),
    inner * 0.6,
  );
  const labelWidth = ctx.measureText(label).width;
  write(ctx, label, left, top, "#9ca3af");
  if (!box.genericCards) {
    ctx.font = font(500, small * 0.85, "mono");
    const number = ellipsize(ctx, "#" + card.number, inner - labelWidth - 8);
    write(ctx, number, right, top, "#9ca3af", "right");
  }

  const nameSize = w * (card.player.length > 20 ? 0.12 : 0.15);
  ctx.font = font(700, nameSize, "display");
  const name = wrap(ctx, card.player.toUpperCase(), inner, 4);
  const team = cardTeam(box, card);
  const block = name.length * nameSize + (team ? small * 1.5 : 0);
  let line = y + (h - block) / 2 + nameSize * 0.8;
  for (const text of name) {
    write(ctx, text, left, line, color.ink);
    line += nameSize;
  }
  if (team) {
    ctx.font = font(400, small * 0.9, "body");
    write(
      ctx,
      ellipsize(ctx, team, inner),
      left,
      line - nameSize * 0.8 + small * 1.3,
      "#9ca3af",
    );
  }

  const bottom = y + h - pad;
  rule(ctx, left, bottom - small * 1.7, inner, 1);
  const run = printRun(box, card);
  let space = inner;
  if (run) {
    ctx.font = font(500, small * 0.85, "mono");
    write(ctx, "/" + run, right, bottom, color.ink, "right");
    space -= ctx.measureText("/" + run).width + 8;
  }
  ctx.font = font(600, small, "display");
  write(
    ctx,
    ellipsize(ctx, variantName(card).toUpperCase(), space),
    left,
    bottom,
    color.ink,
  );
}

/** Draws a photo inside `area`, or the typographic card when there is none. */
function drawCard(
  ctx: Ctx,
  box: Box,
  pull: RankedPull,
  photo: HTMLImageElement | null,
  area: Rect,
) {
  if (!photo) {
    const w = Math.min(area.w, (area.h * 5) / 7);
    drawFiller(ctx, box, pull.card, {
      x: area.x + (area.w - w) / 2,
      y: area.y,
      w,
      h: area.h,
    });
    return;
  }
  const scale = Math.min(
    area.w / photo.naturalWidth,
    area.h / photo.naturalHeight,
  );
  const w = photo.naturalWidth * scale;
  const h = photo.naturalHeight * scale;
  ctx.drawImage(
    photo,
    area.x + (area.w - w) / 2,
    area.y + (area.h - h) / 2,
    w,
    h,
  );
}

function cardLine(box: Box, card: Card) {
  return (
    (box.genericCards ? "" : "#" + card.number + " · ") +
    shareVariant(box, card)
  );
}
const priceText = (p: RankedPull) =>
  p.price ? usd(p.price.cents) : "Unpriced";
const priceColor = (p: RankedPull) =>
  p.cents >= 2500 ? color.gold : p.cents >= 500 ? color.gain : color.ink;

function drawPulls(
  ctx: Ctx,
  box: Box,
  pulls: readonly RankedPull[],
  photos: readonly (HTMLImageElement | null)[],
  { x, y, w, h }: Rect,
) {
  const n = pulls.length;
  const column = w / n;
  for (let i = 1; i < n; i++) rule(ctx, Math.round(x + i * column), y, 1, h);

  pulls.forEach((pull, i) => {
    const photo = photos[i];
    const left = x + i * column;
    const name = pull.card.player.toUpperCase();
    const detail = cardLine(box, pull.card);

    if (n > 2) {
      // Card above its caption.
      const inner = column - 32;
      const mid = left + column / 2;
      drawCard(ctx, box, pull, photo, {
        x: left + 16,
        y,
        w: inner,
        h: h - 94,
      });
      ctx.font = font(700, 26, "display");
      write(
        ctx,
        ellipsize(ctx, name, inner),
        mid,
        y + h - 62,
        color.ink,
        "center",
      );
      ctx.font = font(400, 15, "body");
      write(
        ctx,
        ellipsize(ctx, detail, inner),
        mid,
        y + h - 37,
        color.muted,
        "center",
      );
      ctx.font = font(600, 25, "mono");
      write(ctx, priceText(pull), mid, y + h - 5, priceColor(pull), "center");
      return;
    }

    // One or two cards: a large card with its details beside it.
    const solo = n === 1;
    const gap = solo ? 56 : 28;
    const pad = solo ? 0 : 16;
    const wide = photo && photo.naturalWidth > photo.naturalHeight;
    const cardWidth = wide ? (solo ? 440 : 270) : (h * 5) / 7;
    const space = column - 2 * pad - cardWidth - gap;
    const size = solo
      ? { name: 68, detail: 23, price: 60 }
      : { name: 38, detail: 17, price: 34 };
    ctx.font = font(700, size.name, "display");
    const names = wrap(ctx, name, space, 2);
    let textWidth = Math.max(...names.map((s) => ctx.measureText(s).width));
    ctx.font = font(400, size.detail, "body");
    const details = wrap(ctx, detail, space, 2);
    textWidth = Math.max(
      textWidth,
      ...details.map((s) => ctx.measureText(s).width),
    );
    fit(ctx, priceText(pull), space, 600, size.price, "mono");
    const priceFont = ctx.font;
    textWidth = Math.max(textWidth, ctx.measureText(priceText(pull)).width);

    const start = left + (column - cardWidth - gap - textWidth) / 2;
    drawCard(ctx, box, pull, photo, { x: start, y, w: cardWidth, h });
    const tx = start + cardWidth + gap;
    const block =
      names.length * size.name +
      details.length * size.detail * 1.45 +
      size.price * 1.35;
    let ty = y + (h - block) / 2 + size.name * 0.8;
    ctx.font = font(700, size.name, "display");
    for (const s of names) {
      write(ctx, s, tx, ty, color.ink);
      ty += size.name;
    }
    ty += size.detail * 0.8 - size.name * 0.55;
    ctx.font = font(400, size.detail, "body");
    for (const s of details) {
      write(ctx, s, tx, ty, color.muted);
      ty += size.detail * 1.45;
    }
    ctx.font = priceFont;
    write(ctx, priceText(pull), tx, ty + size.price * 0.8, priceColor(pull));
  });
}

function draw(
  { box, opening, pulls }: ShareCardInput,
  photos: readonly (HTMLImageElement | null)[],
) {
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_WIDTH;
  canvas.height = SHARE_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas is unavailable");
  ctx.imageSmoothingQuality = "high";
  ctx.textBaseline = "alphabetic";
  const right = SHARE_WIDTH - MARGIN;
  const width = right - MARGIN;
  ctx.fillStyle = color.bg;
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);

  // Header
  ctx.font = font(800, 46, "display");
  write(ctx, "RIPONOMICS", MARGIN, 63, color.ink);
  const room = width - ctx.measureText("RIPONOMICS").width - 48;
  const title = box.setName.toUpperCase();
  fit(ctx, title, room, 700, 30, "display", 18);
  write(ctx, ellipsize(ctx, title, room), right, 46, color.ink, "right");
  ctx.font = font(600, 19, "display");
  const format =
    box.format.toUpperCase() +
    (opening.unit === "pack" ? " · SINGLE PACK" : "");
  write(ctx, format, right, 71, color.muted, "right");
  rule(ctx, 0, 92, SHARE_WIDTH, 1);

  // Scoreboard
  const stats = shareStats(opening);
  const signed =
    stats.profit > 0 ? color.gain : stats.profit < 0 ? color.loss : color.ink;
  const cell = width / 4;
  (
    [
      ["SPENT", stats.spent, color.ink],
      ["PULLED", stats.pulled, color.ink],
      ["NET", stats.net, signed],
      ["ROI", stats.roi, signed],
    ] as const
  ).forEach(([label, value, fill], i) => {
    const x = MARGIN + i * cell + (i ? 24 : 0);
    if (i) rule(ctx, Math.round(MARGIN + i * cell), 92, 1, 118);
    ctx.font = font(600, 19, "display");
    write(ctx, label, x, 128, color.muted);
    fit(ctx, value, cell - (i ? 40 : 24), 600, 46, "mono");
    write(ctx, value, x, 182, fill);
  });
  rule(ctx, 0, 210, SHARE_WIDTH, 1);

  // Pulls
  const r = opening.result;
  const standIn = pulls.some(
    ({ card }, i) => photos[i] && artworkFor(box)(card).kind === "simulated",
  );
  ctx.font = font(700, 21, "display");
  write(
    ctx,
    pulls.length > 1 ? "TOP PULLS" : "THE PULL",
    MARGIN,
    242,
    color.ink,
  );
  ctx.font = font(400, 14, "body");
  write(
    ctx,
    [
      box.demo ? "Demo, fictional data" : "Simulated rip",
      r.count + (r.count === 1 ? " card" : " cards"),
      r.missing ? r.missing + " unpriced" : "",
      "Net after selling costs",
      standIn ? "Some photos show the base card" : "",
    ]
      .filter(Boolean)
      .join("  ·  "),
    right,
    241,
    color.muted,
    "right",
  );
  drawPulls(ctx, box, pulls, photos, { x: MARGIN, y: 262, w: width, h: 336 });

  // Footer
  rule(ctx, 0, 618, SHARE_WIDTH, 1);
  ctx.font = font(700, 23, "display");
  write(ctx, "riponomics.com", MARGIN, 654, color.ink);
  ctx.font = font(400, 16, "body");
  write(
    ctx,
    "Real odds. Real comps. Rip before you buy.",
    right,
    653,
    color.muted,
    "right",
  );
  return canvas;
}

const timeout = (ms: number) =>
  new Promise<null>((resolve) => setTimeout(() => resolve(null), ms));

/** Canvas text does not trigger font downloads, so ask for every face used. */
async function loadFonts(text: string) {
  if (!document.fonts) return;
  const faces = [
    font(600, 20, "display"),
    font(700, 20, "display"),
    font(800, 20, "display"),
    font(400, 20, "body"),
    font(500, 20, "mono"),
    font(600, 20, "mono"),
  ];
  await Promise.race([
    Promise.allSettled(faces.map((f) => document.fonts.load(f, text))).then(
      () => document.fonts.ready,
    ),
    timeout(3000),
  ]);
}
function loadPhoto(src: string) {
  const image = new Image();
  const loaded = new Promise<HTMLImageElement | null>((resolve) => {
    image.onload = () => resolve(image.naturalWidth ? image : null);
    image.onerror = () => resolve(null);
  });
  image.src = src;
  return Promise.race([loaded, timeout(6000)]);
}

/** Draws the receipt. Missing photos become typographic cards. */
export async function renderShareCard(input: ShareCardInput) {
  const top = { ...input, pulls: input.pulls.slice(0, MAX_PULLS) };
  const resolve = artworkFor(input.box);
  const text =
    "RIPONOMICS $0123456789 " +
    input.box.setName +
    top.pulls
      .map((p) => p.card.player + p.card.team + p.card.parallel)
      .join("");
  const [photos] = await Promise.all([
    Promise.all(
      top.pulls.map(({ card }) => {
        const art = resolve(card);
        return art.kind === "svg" ? null : loadPhoto(art.src);
      }),
    ),
    loadFonts(text + text.toUpperCase()),
  ]);
  const canvas = draw(top, photos);
  try {
    canvas.getContext("2d")!.getImageData(0, 0, 1, 1);
    return canvas;
  } catch {
    // Photos opened from a file:// page block export, so leave them out.
    return draw(
      top,
      photos.map(() => null),
    );
  }
}

export const shareCardDataUrl = (canvas: HTMLCanvasElement) =>
  canvas.toDataURL("image/png");
export const shareCardBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error("PNG export failed"))),
      "image/png",
    ),
  );
