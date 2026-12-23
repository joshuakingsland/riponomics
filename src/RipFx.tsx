"use client";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { FoilPack } from "./Artwork";
import type { Box } from "./boxes";

/**
 * Pack tear on the rip stage: the sealed foil pack loses its top crimp along
 * a jagged tear, opens, and cards fan out of it. Purely decorative. The rip
 * is already saved, and clicking anywhere skips to the result.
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
  return (
    <div className={"ripFx" + (isBox ? " ripFxBox" : "")} onClick={skip}>
      <p className="srOnly" role="status">
        Opening {isBox ? "box" : "pack"}…
      </p>
      <div className="ripFxPack" aria-hidden>
        {isBox && (
          <div className="ripFxGhost">
            <FoilPack box={box} uidSuffix="ghost" />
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
        <div className="ripFxFoil">
          <FoilPack box={box} uidSuffix="rip" />
          <svg
            className="ripFxTear"
            viewBox="0 0 260 20"
            preserveAspectRatio="none"
          >
            <polyline points="0,10 13,4 26,14 39,5 52,13 65,4 78,15 91,6 104,13 117,3 130,14 143,5 156,12 169,4 182,15 195,6 208,13 221,4 234,14 247,5 260,11" />
          </svg>
        </div>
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
