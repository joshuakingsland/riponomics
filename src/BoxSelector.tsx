import { useState } from "react";
import { Info } from "lucide-react";
import {
  bonusPerBox,
  catalog as installed,
  sportLabels,
  type Box,
  type Sport,
} from "./boxes";
import type { Catalog } from "./boxes/catalog";
import { Modal, Select, usd } from "./Common";
import { plural } from "./stats";

const preference = "riponomics/selected-sku";
/** The last box chosen in this browser, or the default box. */
export function readChoice() {
  try {
    const box = installed.resolve(localStorage.getItem(preference));
    return box.demo ? installed.defaultBox : box;
  } catch {
    return installed.defaultBox;
  }
}
export function saveChoice(box: Box) {
  try {
    localStorage.setItem(preference, box.model.sku);
  } catch {}
}

/** Bonus packs in or around a box, such as "+ 1 Silver Pack (not simulated)". */
export function bonusNotes({ model, unmodeledBonusPacks }: Box) {
  const named = (model.bonusPacks ?? []).filter((b) => b.includedInBox);
  const plain =
    bonusPerBox(model) - named.reduce((n, b) => n + b.packsPerBox, 0);
  return [
    ...(plain ? ["+ " + plural(plain, "bonus pack")] : []),
    ...named.map((b) => "+ " + plural(b.packsPerBox, b.name)),
    ...unmodeledBonusPacks.map(
      (b) => "+ " + plural(b.packsPerBox, b.name) + " (not simulated)",
    ),
  ];
}
/** Retailer and date of the starting price, linked when a listing is known. */
function Listing({ market }: { market: NonNullable<Box["marketPrice"]> }) {
  const text = [market.retailer, date(market.date)].filter(Boolean).join(" · ");
  return market.url ? (
    <a href={market.url} title={market.note}>
      {text}
    </a>
  ) : (
    <small title={market.note}>{text}</small>
  );
}
const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    dateStyle: "medium",
    timeZone: "UTC",
  });

/** Dropdown of every box, grouped by sport once there is more than one. */
export function BoxSelect({
  catalog,
  box,
  choose,
  sport = null,
  demos = false,
}: {
  catalog: Catalog;
  box: Box;
  choose: (id: string) => void;
  sport?: Sport | null;
  demos?: boolean;
}) {
  const { sports } = catalog;
  const options = (boxes: readonly Box[]) =>
    boxes.map((b) => (
      <option key={b.id} value={b.id}>
        {b.name + (b.demo ? " · Demo" : "")}
      </option>
    ));
  // A filter never changes the selection, so the current box stays listed.
  const hidden = sport && !box.demo && box.sport !== sport;
  return (
    <Select label="Choose a box" value={box.id} change={choose}>
      {hidden && <optgroup label="Selected">{options([box])}</optgroup>}
      {sports.length > 1
        ? sports
            .filter((s) => !sport || s === sport)
            .map((s) => (
              <optgroup key={s} label={sportLabels[s]}>
                {options(catalog.inSport(s))}
              </optgroup>
            ))
        : options(catalog.boxes)}
      {demos &&
        (sports.length > 1 ? (
          <optgroup label="Demo">{options(catalog.demos)}</optgroup>
        ) : (
          options(catalog.demos)
        ))}
    </Select>
  );
}
export function BoxSelector({
  catalog,
  box,
  choose,
}: {
  catalog: Catalog;
  box: Box;
  choose: (id: string) => void;
}) {
  const [sport, filter] = useState<Sport | null>(null);
  const [details, show] = useState(false);
  const { sports } = catalog;
  const { marketPrice: market } = box;
  return (
    <section className="boxBar" aria-label="Box selector">
      <div className="width">
        {sports.length > 1 && (
          <div className="sports" role="group" aria-label="Filter by sport">
            {[null, ...sports].map((s) => (
              <button
                key={s ?? "all"}
                aria-pressed={sport === s}
                onClick={() => filter(s)}
              >
                {s ? sportLabels[s] : "All"}
              </button>
            ))}
          </div>
        )}
        <BoxSelect {...{ catalog, box, choose, sport }} />
        <div className="boxFacts">
          <span className={"sportBadge " + box.sport}>
            {sportLabels[box.sport]}
          </span>
          <button aria-label="Format details" onClick={() => show(true)}>
            {box.format}
            <Info />
          </button>
          <strong>
            {usd(box.startingPrices.box)}
            {market ? (
              <Listing market={market} />
            ) : (
              <small>example price</small>
            )}
          </strong>
          <span>
            {box.packsPerBox} packs × {box.cardsPerPack} cards
          </span>
          {bonusNotes(box).map((note) => (
            <span key={note}>{note}</span>
          ))}
        </div>
      </div>
      {details && (
        <Modal
          title="Format details"
          fictional={box.demo}
          close={() => show(false)}
        >
          <h3>
            {box.setName} · {box.format} · {box.model.sku}
          </h3>
          {!box.demo && <p>{box.sources[0].fact}</p>}
          {box.notes.details.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {market ? (
            <p>
              The box price starts at {usd(box.startingPrices.box)}, based on{" "}
              {market.url ? <a href={market.url}>a listing</a> : "a price"}
              {market.retailer && " from " + market.retailer} seen{" "}
              {date(market.date)}. {market.note} The pack price starts at an
              even share of the box. Enter your own purchase cost. Resale values
              are unknown unless you supply them.
            </p>
          ) : (
            <p>
              Pack and box prices and costs are saved separately. An opening is
              charged once at the first card. All cards are counted immediately.
            </p>
          )}
          <a href={"/how-it-works" + (box.demo ? "" : "#box")}>
            {box.demo
              ? "See the odds and rules"
              : "View rates and model assumptions"}
          </a>
        </Modal>
      )}
    </section>
  );
}
