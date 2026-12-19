"use client";
import { Fragment, useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  bonusPerBox,
  catalog,
  sportLabels,
  type Box,
  type Sport,
} from "./boxes";
import type { Catalog } from "./boxes/catalog";
import { BoxThumb } from "./Artwork";
import { Modal, onNavigate, usd } from "./Common";
import { packLayout, plural } from "./stats";

const storageKey = "riponomics/selected-box";

/** Reads the user's last selected box, falling back to the default. */
export function readChoice() {
  try {
    return catalog.resolve(localStorage.getItem(storageKey));
  } catch {
    return catalog.defaultBox;
  }
}

export function saveChoice(box: Box) {
  try {
    localStorage.setItem(storageKey, box.id);
  } catch {}
}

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

const date = (iso: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso + "T00:00:00Z"));

function Listing({ market }: { market: NonNullable<Box['marketPrice']> }) {
  const label = [market.retailer, date(market.date)].filter(Boolean).join(" · ");
  return market.url ? (
    <a href={market.url} title={market.note}>
      {label}
    </a>
  ) : (
    <small title={market.note}>{label}</small>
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
  const [details, show] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [sport, setSport] = useState<Sport | "all">("all");
  const sports = sport === "all" ? catalog.sports : [sport];
  const hidden =
    sport !== "all" && !box.demo && box.sport !== sport;
  const market = box.marketPrice;
  useEffect(
    () =>
      onNavigate(() => {
        show(false);
        setPickerOpen(false);
      }),
    [],
  );
  function pick(id: string) {
    choose(id);
    setPickerOpen(false);
  }

  return (
    <section className="boxBar" aria-label="Product" data-box-id={box.id}>
      <div className="width">
        <div className="setCard">
          <div className="setBanner">
            <div className="setBannerLeft">
              <BoxThumb box={box} className="setThumb" />
              <div className="setTitleBlock">
                <div className="setTitleRow">
                  <strong className="setTitle">{box.setName}</strong>
                  <span className="setYear">{box.year}</span>
                </div>
                <div className="setSub boxFacts">
                  {/* One flex item, so the facts wrap like a sentence. CSS adds
                      the dot after each fact, so hiding one hides its dot. */}
                  <span className="boxFactsLine">
                    <span>{sportLabels[box.sport]}</span>{" "}
                    <span>{box.format}</span>{" "}
                    <span>{packLayout(box)}</span>{" "}
                    {bonusNotes(box).map((note) => (
                      <Fragment key={note}>
                        <span>{note}</span>{" "}
                      </Fragment>
                    ))}
                    <span>
                      <strong>{usd(box.startingPrices.box)}</strong>
                      <span className="boxListing">
                        {" "}
                        {market ? (
                          <Listing market={market} />
                        ) : (
                          <small>example price</small>
                        )}
                      </span>
                    </span>{" "}
                    <span>
                      <button
                        type="button"
                        aria-label="Format details"
                        onClick={() => show(true)}
                      >
                        Details
                      </button>
                    </span>
                  </span>
                </div>
              </div>
            </div>
            <div className="setBannerRight">
              <small>Hobby box</small>
              <strong>{usd(box.startingPrices.box)}</strong>
            </div>
            <button
              type="button"
              className="changeSetBtn"
              onClick={() => setPickerOpen(true)}
            >
              Change box
            </button>
          </div>
        </div>
      </div>

      <Modal
        title="Choose a Hobby Box"
        fictional={false}
        open={pickerOpen}
        close={() => setPickerOpen(false)}
      >
        {catalog.sports.length > 1 && (
          <div className="pickerPills" role="group" aria-label="Filter by sport">
            {(["all", ...catalog.sports] as const).map((key) => (
              <button
                key={key}
                aria-pressed={sport === key}
                onClick={() => setSport(key)}
              >
                {key === "all" ? "All" : sportLabels[key]}
              </button>
            ))}
          </div>
        )}
        <span className="selectWrap pickerSelect">
          <select
            aria-label="Choose a box"
            value={box.id}
            onChange={(e) => pick(e.target.value)}
          >
            {hidden && (
              <optgroup label="Selected">
                <option value={box.id}>{box.name}</option>
              </optgroup>
            )}
            {sports.map((s) => (
              <optgroup key={s} label={sportLabels[s]}>
                {catalog.inSport(s).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} — {usd(b.startingPrices.box)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <ChevronDown />
        </span>
        <div className="boxPickerGrid">
          {catalog.boxes
            .filter((b) => sport === "all" || b.sport === sport)
            .map((b) => {
              const selected = b.id === box.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  className={"boxPickerTile" + (selected ? " active" : "")}
                  data-box-id={b.id}
                  aria-current={selected || undefined}
                  onClick={() => pick(b.id)}
                >
                  <BoxThumb box={b} lazy />
                  <div>
                    <span className={"sportBadge " + b.sport}>
                      {sportLabels[b.sport]}
                    </span>
                    <b>{b.setName}</b>
                    <small>
                      {packLayout(b)}
                    </small>
                    <strong>{usd(b.startingPrices.box)}</strong>
                  </div>
                </button>
              );
            })}
        </div>
      </Modal>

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
              even share of the box. Enter your own purchase cost.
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

export function BoxSelect({
  catalog,
  box,
  choose,
}: {
  catalog: Catalog;
  box: Box;
  choose: (id: string) => void;
  demos?: boolean;
}) {
  return (
    <label className="boxPick">
      <span>Choose a box</span>
      <span className="selectWrap">
        <select
          aria-label="Choose a box"
          value={box.id}
          onChange={(e) => choose(e.target.value)}
        >
          {catalog.sports.map((s) => (
            <optgroup key={s} label={sportLabels[s]}>
              {catalog.inSport(s).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <ChevronDown />
      </span>
    </label>
  );
}
