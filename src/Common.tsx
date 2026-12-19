"use client";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { X, ChevronDown } from "lucide-react";
import { demo } from "./model";
export const usd = (x: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    x / 100,
  );
export const pct = (x: number) => (100 * x).toFixed(2) + "%";
export const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
/**
 * Runs `close` when the user moves to another page or comes back to this one.
 * Back and Forward between entries with the same hash only fire popstate.
 */
export function onNavigate(close: () => void) {
  const restored = (e: PageTransitionEvent) => {
    if (e.persisted) close();
  };
  window.addEventListener("hashchange", close);
  window.addEventListener("popstate", close);
  window.addEventListener("pageshow", restored);
  return () => {
    window.removeEventListener("hashchange", close);
    window.removeEventListener("popstate", close);
    window.removeEventListener("pageshow", restored);
  };
}
export function Header() {
  const [path, set] = useState("");
  useEffect(() => {
    const changed = () =>
      set(
        location.protocol === "file:"
          ? ["#help", "#box"].includes(location.hash)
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
        <div className="brand">
          {/* A plain link: next/link changes the hash without a hashchange event. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="logo" href="/#rip" aria-label="Riponomics home">
            RIPONOMICS
          </a>
          <p className="tagline">
            {
              "Rip virtual boxes. Discover the real odds. See what you'd actually make."
            }
          </p>
        </div>
        <nav>
          {(
            [
              ["rip", "Rip"],
              ["simulate", "Simulate"],
              ["chase", "Chase"],
            ] as const
          ).map(([key, title]) => (
            <a
              key={key}
              aria-current={path === key ? "page" : undefined}
              href={"/#" + key}
            >
              {title}
            </a>
          ))}
          <a
            className="help"
            href="/how-it-works"
            aria-current={path === "help" ? "page" : undefined}
          >
            Methodology
          </a>
        </nav>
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
  open = true,
}: {
  /** Pass false to keep the dialog in the page while it is closed. */
  open?: boolean;
  fictional?: boolean;
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    const el = ref.current!;
    const opener = document.activeElement;
    el.showModal();
    return () => {
      el.close();
      // Return focus even when one dialog replaces another.
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        close();
      }}
      onClose={(e) => {
        // Browsers can skip "cancel" on a repeated Escape and close directly.
        if (e.currentTarget.isConnected && !e.currentTarget.open) close();
      }}
    >
      <div className="line">
        <h2>{title}</h2>
        <button className="icon" onClick={close} aria-label="Close">
          <X />
        </button>
      </div>
      {fictional && <Badge />}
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
        {copied ? "Copied" : "Copy summary"}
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
