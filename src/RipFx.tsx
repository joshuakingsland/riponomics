"use client";
import {
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type SyntheticEvent,
} from "react";
import { FoilPack, ripArtFor } from "./Artwork";
import type { Box } from "./boxes";

/** Heights of the jagged tear, 0 to 20, at 21 evenly spaced points. */
const TEAR = [
  10, 4, 14, 5, 13, 4, 15, 6, 13, 3, 14, 5, 12, 4, 15, 6, 13, 4, 14, 5, 11,
];
const TEAR_POINTS = TEAR.map((y, i) => `${i * 13},${y}`).join(" ");

// On real artwork the tear runs through the top crimp, about 10-13% down.
// The strip and the body share one jagged edge so they meet exactly.
const TEAR_TOP = 9.5;
const TEAR_SPAN = 5;
const edge = TEAR.map(
  (y, i) => `${i * 5}% ${TEAR_TOP + (y / 20) * TEAR_SPAN}%`,
);
const CLIP_TOP = `polygon(0 0, 100% 0, ${[...edge].reverse().join(", ")})`;
const CLIP_BODY = `polygon(${edge.join(", ")}, 100% 100%, 0 100%)`;

/** Natural width / height of artwork already loaded, by src. */
const ratios = new Map<string, number>();
const noteRatio = (src: string, img: HTMLImageElement) => {
  if (img.naturalWidth && img.naturalHeight)
    ratios.set(src, img.naturalWidth / img.naturalHeight);
};

/**
 * Warms the cache with the box's real pack artwork so the tear starts with
 * the image decoded and its shape known. Safe to call on every render.
 */
export function preloadRipArt(box: Box) {
  if (typeof Image === "undefined") return;
  const art = ripArtFor(box);
  if (art.kind !== "photo" || ratios.has(art.src)) return;
  ratios.set(art.src, NaN); // In flight.
  const img = new Image();
  img.decoding = "async";
  img.onload = () => noteRatio(art.src, img);
  img.onerror = () => ratios.delete(art.src);
  img.src = art.src;
}

const knownRatio = (src: string) => {
  const r = ratios.get(src);
  return r && Number.isFinite(r) ? r : null;
};

/**
 * Pack tear on the rip stage: the sealed pack loses its top crimp along a
 * jagged tear, opens, and cards fan out of it. Real boxes tear their real
 * product artwork; the demo box tears the illustrated foil. Purely
 * decorative. The rip is already saved, and clicking anywhere skips to the
 * result.
 */
export function RipFx({
  box,
  isBox,
  cards,
  skip,
}: {
  box: Box;
  isBox: boolean;
  cards: number;
  skip: () => void;
}) {
  const fan = Math.max(3, Math.min(5, cards));
  const art = ripArtFor(box);
  const src = art.kind === "photo" ? art.src : "";
  const [ratio, setRatio] = useState(() => (src ? knownRatio(src) : null));
  const measure = (e: SyntheticEvent<HTMLImageElement>) => {
    noteRatio(src, e.currentTarget);
    const r = knownRatio(src);
    if (r && r !== ratio) setRatio(r);
  };
  // Ref callback catches an image that finished before React attached onLoad.
  const measureRef = (img: HTMLImageElement | null) => {
    if (!img?.complete || ratio) return;
    noteRatio(src, img);
    const r = knownRatio(src);
    if (r) setRatio(r);
  };

  const photo = art.kind === "photo";
  // Until the real shape is known, guess: packs are tall, boxes are wide.
  const ar = ratio ?? (photo && art.photo === "box" ? 1.3 : 0.62);
  const img = (className: string, ref?: typeof measureRef) => (
    // Plain img keeps the standalone HTML build free of the Next image server.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      className={className}
      src={src}
      alt=""
      draggable={false}
      loading="eager"
      decoding="sync"
      fetchPriority="high"
      onLoad={ref ? measure : undefined}
    />
  );
  const tear = (
    <svg className="ripFxTear" viewBox="0 0 260 20" preserveAspectRatio="none">
      <polyline points={TEAR_POINTS} />
    </svg>
  );

  return (
    <div className={"ripFx" + (isBox ? " ripFxBox" : "")} onClick={skip}>
      <p className="srOnly" role="status">
        Opening {isBox ? "box" : "pack"}…
      </p>
      <div
        className={"ripFxPack" + (photo ? " ripFxPhoto" : "")}
        data-photo={photo ? art.photo : undefined}
        style={photo ? ({ "--ar": ar } as CSSProperties) : undefined}
        aria-hidden
      >
        {isBox && (
          <div className="ripFxGhost">
            {photo ? (
              img("ripFxArtImg")
            ) : (
              <FoilPack box={box} uidSuffix="ghost" />
            )}
          </div>
        )}
        <div className="ripFxCards">
          {Array.from({ length: fan }, (_, i) => (
            <div
              key={i}
              className="ripFxCard"
              style={
                {
                  "--i": i,
                  "--f": i - (fan - 1) / 2,
                } as CSSProperties
              }
            >
              <div className="cardBackInner">
                <span className="cardBackLogo">RIPONOMICS</span>
                <small>{box.year}</small>
              </div>
            </div>
          ))}
        </div>
        {photo ? (
          <div className="ripFxFoil">
            <div className="ripFxArtBody" style={{ clipPath: CLIP_BODY }}>
              {img("ripFxArtImg", measureRef)}
              <span className="ripFxSheen" />
            </div>
            <div className="ripFxArtTop" style={{ clipPath: CLIP_TOP }}>
              {img("ripFxArtImg")}
              <span className="ripFxSheen" />
            </div>
            {tear}
          </div>
        ) : (
          <div className="ripFxFoil">
            <FoilPack box={box} uidSuffix="rip" />
            {tear}
          </div>
        )}
      </div>
      <button
        type="button"
        className="ripFxSkip"
        onClick={(e) => {
          e.stopPropagation();
          skip();
        }}
      >
        Skip
      </button>
    </div>
  );
}

// Pointer tilt and holo sheen for pulled hits. Custom properties only, set
// at most once per frame, so nothing reflows.
const pending = new WeakMap<HTMLElement, number>();
const points = new WeakMap<HTMLElement, { x: number; y: number }>();

const canTilt = (el: HTMLElement) =>
  typeof matchMedia === "function" &&
  matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  ).matches &&
  !el.closest("main.reduced");

/** Max tilt either way, in degrees. */
const MAX_TILT = 8;

export function tiltMove(e: ReactPointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  points.set(el, { x: e.clientX, y: e.clientY });
  if (pending.has(el) || !canTilt(el)) return;
  pending.set(
    el,
    requestAnimationFrame(() => {
      pending.delete(el);
      const p = points.get(el);
      if (!p) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = Math.min(1, Math.max(0, (p.x - r.left) / r.width));
      const y = Math.min(1, Math.max(0, (p.y - r.top) / r.height));
      el.style.setProperty("--rx", ((0.5 - y) * 2 * MAX_TILT).toFixed(2) + "deg");
      el.style.setProperty("--ry", ((x - 0.5) * 2 * MAX_TILT).toFixed(2) + "deg");
      el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      el.dataset.tilt = "";
    }),
  );
}

export function tiltLeave(e: ReactPointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const frame = pending.get(el);
  if (frame !== undefined) cancelAnimationFrame(frame);
  pending.delete(el);
  points.delete(el);
  for (const k of ["--rx", "--ry", "--mx", "--my"]) el.style.removeProperty(k);
  delete el.dataset.tilt;
}
