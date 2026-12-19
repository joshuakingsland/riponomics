import { pullTier } from "./badges";
import { boxPhotoSrc } from "./Artwork";
import { cardTeam, type Box, type Card } from "./boxes";
import { artworkFor, variantKind } from "./artworkLookup";
import { cardTypeName, cardTypeWithRun, printRun } from "./cardType";
import { pct, usd } from "./Common";
import { roi } from "./pricing";
import type { RankedPull } from "./Results";
import type { Opening } from "./session";

export const SHARE_WIDTH = 1080;
export const SHARE_HEIGHT = 1350;
const MARGIN = 48;

export const sharePalette = {
  bg: "#F3ECDD",
  card: "#FBF8F0",
  kraft: "#E8DEC8",
  ink: "#191612",
  muted: "#5C5449",
  gain: "#1C6B43",
  loss: "#C93326",
  gold: "#B97D10",
  navy: "#1E3A5F",
} as const;
const color = sharePalette;
const family = {
  display: '"Bitter", Georgia, serif',
  body: '"Libre Franklin", system-ui, sans-serif',
  mono: '"Courier Prime", ui-monospace, monospace',
};
const font = (weight: number, size: number, kind: keyof typeof family) =>
  `${weight} ${size}px ${family[kind]}`;

export type ShareCardInput = {
  box: Box;
  opening: Opening;
  /** Every card in the opening, highest value first. */
  pulls: readonly RankedPull[];
};

export function shareStats({ result: r }: Opening) {
  const profit = r.net - r.spend;
  const ratio = roi(profit, r.spend);
  return {
    spent: usd(r.spend),
    gross: usd(r.gross),
    netProceeds: usd(r.net),
    profitLoss: (profit > 0 ? "+" : "") + usd(profit),
    roi: ratio === null ? "—" : pct(ratio),
    profit,
    excludedNote: r.missing
      ? `excludes ${r.missing} unpriced card${r.missing === 1 ? "" : "s"}`
      : null,
  };
}

/** Accent of the typographic card. Follows the .fillerCard tones. */
function tone(box: Box, card: Card) {
  if (card.parallel === "Base") return color.muted;
  const group = box.groupOf(card.parallel);
  const kind =
    group === "Hit"
      ? "hit"
      : group === "Insert"
        ? "insert"
        : group === "Parallel"
          ? "parallel"
          : variantKind(card.parallel, box.rateIndex);
  if (kind === "insert") return color.navy;
  if (kind !== "parallel") return color.loss;
  return printRun(box, card) || /\bgold\b/i.test(card.parallel)
    ? color.gold
    : color.navy;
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
  ctx.fillStyle = color.muted;
  ctx.fillRect(x, y, w, h);
}

type Rect = { x: number; y: number; w: number; h: number };

function drawFiller(ctx: Ctx, box: Box, card: Card, { x, y, w, h }: Rect) {
  const accent = tone(box, card);
  ctx.fillStyle = color.card;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color.kraft;
  ctx.fillRect(x, y, w, 32);
  ctx.fillRect(x, y + h - 34, w, 34);
  ctx.fillStyle = accent;
  ctx.fillRect(x, y, w, 6);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);

  const pad = w * 0.09;
  const left = x + pad;
  const right = x + w - pad;
  const inner = w - 2 * pad;
  const small = Math.max(12, w * 0.068);

  const top = y + 23;
  ctx.font = font(600, small, "display");
  const label = ellipsize(
    ctx,
    box.artwork.cardLabel.toUpperCase(),
    inner * 0.6,
  );
  const labelWidth = ctx.measureText(label).width;
  write(ctx, label, left, top, color.muted);
  if (!box.genericCards) {
    ctx.font = font(400, small * 0.85, "mono");
    const number = ellipsize(ctx, "#" + card.number, inner - labelWidth - 8);
    write(ctx, number, right, top, color.muted, "right");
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
      color.muted,
    );
  }

  const bottom = y + h - 13;
  rule(ctx, left, y + h - 34, inner, 1);
  const run = printRun(box, card);
  let space = inner;
  if (run) {
    ctx.font = font(400, small * 0.85, "mono");
    write(ctx, "/" + run, right, bottom, color.ink, "right");
    space -= ctx.measureText("/" + run).width + 8;
  }
  ctx.font = font(600, small, "display");
  write(
    ctx,
    ellipsize(ctx, cardTypeName(card).toUpperCase(), space),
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
  drawPhoto(ctx, photo, area);
}

function drawPhoto(ctx: Ctx, photo: HTMLImageElement, area: Rect) {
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
    cardTypeWithRun(box, card)
  );
}
const priceText = (p: RankedPull) =>
  p.price ? usd(p.price.cents) : "Unpriced";
function priceColor(p: RankedPull, box: Box) {
  const tier = pullTier(p, box);
  return tier === "chase"
    ? color.gold
    : tier === "hit"
      ? color.gain
      : color.ink;
}

export function shareCardText({ box, opening, pulls }: ShareCardInput) {
  const best = pulls[0];
  const stats = shareStats(opening);
  return {
    brand: "RIPONOMICS",
    badge: "SIMULATED",
    title: box.setName,
    format:
      box.format.toUpperCase() +
      (opening.unit === "pack" ? " · SINGLE PACK" : "") +
      (box.demo ? " · FICTIONAL DATA" : ""),
    player: best?.card.player ?? "No cards",
    detail: best ? cardLine(box, best.card) : "",
    price: best ? priceText(best) : "",
    rows: [
      ["Spent", stats.spent],
      ["Gross value", stats.gross],
      ["Net proceeds", stats.netProceeds],
      ["Profit / loss", stats.profitLoss],
      ["ROI", stats.roi],
    ] as const,
    profit: stats.profit,
    note: stats.excludedNote,
    site: "riponomics.vercel.app",
    footer: "Simulated opening · No real cards or purchases",
  };
}

function draw(
  input: ShareCardInput,
  photo: HTMLImageElement | null,
  boxPhoto: HTMLImageElement | null,
) {
  const {
    box,
    pulls: [best],
  } = input;
  const copy = shareCardText(input);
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

  ctx.strokeStyle = color.ink;
  ctx.lineWidth = 2;
  for (const inset of [8, 14]) {
    ctx.strokeRect(
      inset,
      inset,
      SHARE_WIDTH - inset * 2,
      SHARE_HEIGHT - inset * 2,
    );
  }
  ctx.fillStyle = color.loss;
  ctx.fillRect(15, 15, SHARE_WIDTH - 30, 6);

  fit(ctx, copy.brand, 660, 800, 94, "display");
  write(ctx, copy.brand, MARGIN, 124, color.ink);
  ctx.save();
  ctx.translate(880, 93);
  ctx.rotate(-0.06);
  ctx.strokeStyle = color.loss;
  ctx.lineWidth = 5;
  ctx.strokeRect(-148, -36, 296, 72);
  ctx.lineWidth = 1;
  ctx.strokeRect(-141, -29, 282, 58);
  fit(ctx, copy.badge, 260, 800, 43, "display");
  write(ctx, copy.badge, 0, 14, color.loss, "center");
  ctx.restore();

  ctx.fillStyle = color.kraft;
  ctx.fillRect(MARGIN, 164, width, 172);
  if (boxPhoto) drawPhoto(ctx, boxPhoto, { x: 67, y: 174, w: 152, h: 152 });
  const titleX = boxPhoto ? 243 : 76;
  const room = right - titleX - 24;
  fit(ctx, copy.title, room, 700, 52, "display");
  write(ctx, copy.title, titleX, 244, color.navy);
  fit(ctx, copy.format, room, 700, 30, "mono");
  write(ctx, copy.format, titleX, 296, color.muted);

  ctx.fillStyle = color.ink;
  ctx.fillRect(54, 366, width, 398);
  ctx.fillStyle = color.card;
  ctx.fillRect(MARGIN, 360, width, 398);
  ctx.strokeRect(MARGIN, 360, width, 398);
  if (best) drawCard(ctx, box, best, photo, { x: 72, y: 384, w: 280, h: 350 });
  const x = 388;
  const space = right - x - 24;
  ctx.fillStyle = color.navy;
  ctx.fillRect(x, 393, 208, 48);
  ctx.font = font(700, 30, "mono");
  write(ctx, "BEST PULL", x + 104, 427, color.card, "center");
  fit(ctx, copy.player, space, 800, 62, "display");
  write(ctx, copy.player, x, 519, color.ink);
  ctx.font = font(400, 30, "body");
  wrap(ctx, copy.detail, space, 3).forEach((line, i) =>
    write(ctx, line, x, 568 + i * 36, color.muted),
  );
  if (best) {
    fit(ctx, copy.price, space, 700, 66, "mono");
    write(ctx, copy.price, x, 717, priceColor(best, box));
    if (photo && artworkFor(box)(best.card).kind === "simulated") {
      ctx.font = font(400, 20, "body");
      write(ctx, "Base card shown", right - 24, 746, color.muted, "right");
    }
  }

  const signed =
    copy.profit > 0 ? color.gain : copy.profit < 0 ? color.loss : color.ink;
  rule(ctx, MARGIN, 986, width, 3);
  rule(ctx, MARGIN, 994, width, 1);
  copy.rows.forEach(([label, value], i) => {
    const emphasized = i >= 3;
    const y = [838, 901, 964, 1074, 1150][i];
    ctx.font = font(700, emphasized ? 49 : 37, "display");
    write(ctx, label, MARGIN, y, color.navy);
    fit(ctx, value, 615, 700, emphasized ? 78 : 47, "mono");
    write(ctx, value, right, y, emphasized ? signed : color.ink, "right");
  });
  if (copy.note) {
    ctx.font = font(400, 27, "body");
    write(ctx, copy.note, right, 1193, color.muted, "right");
  }
  rule(ctx, MARGIN, 1214, width, 2);
  ctx.font = font(700, 36, "display");
  write(ctx, copy.site, 540, 1261, color.navy, "center");
  ctx.font = font(400, 25, "body");
  write(ctx, copy.footer, 540, 1304, color.muted, "center");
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
    font(400, 20, "mono"),
    font(700, 20, "mono"),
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
  image.crossOrigin = "anonymous";
  image.src = src;
  return Promise.race([loaded, timeout(6000)]);
}

/** Draws the receipt. Missing photos become typographic cards. */
export async function renderShareCard(input: ShareCardInput) {
  const best = input.pulls[0];
  const art = best && artworkFor(input.box)(best.card);
  const boxSrc = boxPhotoSrc(input.box);
  const text = JSON.stringify(shareCardText(input));
  const [photo, boxPhoto] = await Promise.all([
    art && art.kind !== "svg" ? loadPhoto(art.src) : null,
    boxSrc ? loadPhoto(boxSrc) : null,
    loadFonts(text + text.toUpperCase()),
  ]);
  const canvas = draw(input, photo, boxPhoto);
  try {
    canvas.getContext("2d")!.getImageData(0, 0, 1, 1);
    return canvas;
  } catch {
    // Photos opened from a file:// page block export, so leave them out.
    return draw(input, null, null);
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
