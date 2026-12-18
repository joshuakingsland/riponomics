"use client";
import Link from "next/link";
import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  ChartColumn,
  Layers,
  Crosshair,
  CircleHelp,
  X,
  Copy,
  Check,
  ChevronDown,
} from "lucide-react";
import { demo } from "./model";
export const usd = (x: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    x / 100,
  );
export const pct = (x: number) => (100 * x).toFixed(2) + "%";
export const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
export function Header() {
  const [path, set] = useState("");
  useEffect(() => {
    const changed = () =>
      set(
        location.protocol === "file:"
          ? ["#help", "#topps"].includes(location.hash)
            ? "help"
            : location.hash.slice(1) || "rip"
          : location.pathname === "/"
            ? location.hash.slice(1) || "rip"
            : "help",
      );
    changed();
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  return (
    <header className="bar">
      <div className="width">
        <Link className="logo" href="/#rip" aria-label="Riponomics home">
          <svg viewBox="0 0 40 38" width="39" height="39" aria-hidden>
            <path d="M8 2H39L29 36H0Z" fill="#d73529" />
            <path d="M24 1L9 21H18L12 37L30 15H21Z" fill="#fffaf0" />
          </svg>
          RIPONOMICS
        </Link>
        <nav>
          {(
            [
              ["rip", "Rip packs", Layers],
              ["simulate", "Simulate", ChartColumn],
              ["chase", "Chase", Crosshair],
            ] as const
          ).map(([key, title, Icon]) => (
            <a
              key={key}
              aria-current={path === key ? "page" : undefined}
              href={"/#" + key}
            >
              <Icon />
              {title}
            </a>
          ))}
        </nav>
        <a
          className="help"
          href="/how-it-works"
          aria-current={path === "help" ? "page" : undefined}
        >
          <CircleHelp />
          How it works
        </a>
      </div>
    </header>
  );
}
export const Badge = () => <span className="badge">{demo}</span>;
export function Modal({
  title,
  close,
  children,
  fictional = true,
}: {
  fictional?: boolean;
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="line">
        <h2>{title}</h2>
        <button className="icon" onClick={close} aria-label="Close">
          <X />
        </button>
      </div>
      {fictional ? (
        <Badge />
      ) : (
        <span className="badge realBadge">Estimated pulls</span>
      )}
      {children}
    </dialog>
  );
}
export function Share({ summary }: { summary: string }) {
  const [copied, set] = useState(false);
  return (
    <>
      <textarea
        aria-label="Shareable summary"
        readOnly
        value={summary}
        onFocus={(e) => e.target.select()}
      />
      <button
        className="primary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(summary);
            set(true);
          } catch {
            document.querySelector("textarea")?.select();
          }
        }}
      >
        {copied ? (
          <>
            <Check /> Copied
          </>
        ) : (
          <>
            <Copy /> Copy summary
          </>
        )}
      </button>
    </>
  );
}
export function Select({
  label,
  value,
  change,
  children,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
  children: ReactNode;
}) {
  return (
    <label>
      {label}
      <span className="field">
        <select
          aria-label={label}
          value={value}
          onChange={(e) => change(e.target.value)}
        >
          {children}
        </select>
        <ChevronDown />
      </span>
    </label>
  );
}
export function Money({
  label,
  value,
  change,
  percent = false,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
  percent?: boolean;
}) {
  return (
    <label>
      {label}
      <span className="field cash">
        <span>{percent ? "%" : "$"}</span>
        <input
          aria-label={label}
          inputMode="decimal"
          required
          value={value}
          onFocus={(e) => e.target.select()}
          onChange={(e) => change(e.target.value)}
        />
      </span>
    </label>
  );
}
export function AdSlot({ content }: { content?: ReactNode }) {
  return content ? (
    <aside style={{ minHeight: 100 }} aria-label="Advertisement">
      {content}
    </aside>
  ) : null;
}
