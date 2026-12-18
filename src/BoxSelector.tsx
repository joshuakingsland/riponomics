"use client";
import { useState } from "react";
import { ChevronDown, Grid2x2, Info } from "lucide-react";
import {
  bonusPerBox,
  catalog,
  sportLabels,
  type Box,
  type Sport,
} from "./boxes";
import type { Catalog } from "./boxes/catalog";
import { Modal, usd } from "./Common";
import { plural } from "./stats";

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

function boxPhotoSrc(box: Box): string | null {
  const photo = box.artwork.samples.find((s) => s.id === "box");
  if (!photo) return null;
  return box.artwork.path + photo.id + "." + photo.ext;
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
  const thumb = boxPhotoSrc(box);

  return (
    <section className="boxBar" aria-label="Product">
      <div className="width">
        <div className="setCard">
          {/* Dark navy header bar inspired by Post Chase Clarity */}
          <div className="setBanner">
            <div className="setBannerLeft">
              {thumb && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  className="setThumb"
                  src={thumb}
                  alt={box.setName}
                  width={38}
                  height={48}
                />
              )}
              <div className="setTitleBlock">
                <div className="setTitleRow">
                  <strong className="setTitle">{box.setName}</strong>
                  <span className="setYear">{box.year}</span>
                </div>
                <span className="setSub">
                  {sportLabels[box.sport]} · {box.packsPerBox} packs ×{" "}
                  {box.cardsPerPack} cards
                </span>
              </div>
              <button
                type="button"
                className="changeSetBtn"
                onClick={() => setPickerOpen(true)}
              >
                <Grid2x2 />
                Change Box
              </button>
            </div>
            <div className="setBannerRight">
              <small>Hobby box market</small>
              <strong>{usd(box.startingPrices.box)}</strong>
            </div>
          </div>

          {/* Compact selector & facts bar */}
          <div className="setControls">
            {catalog.sports.length > 1 && (
              <div
                className="sportPills"
                role="group"
                aria-label="Filter by sport"
              >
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

            <div className="setSelectRow">
              <label className="boxPick">
                <span className="srOnly">Choose a box</span>
                <span className="selectWrap">
                  <select
                    aria-label="Choose a box"
                    value={box.id}
                    onChange={(e) => choose(e.target.value)}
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
              </label>

              <div className="boxFacts">
                <span className={"sportBadge " + box.sport}>
                  {sportLabels[box.sport]}
                </span>
                <button
                  type="button"
                  aria-label="Format details"
                  onClick={() => show(true)}
                >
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
          </div>
        </div>
      </div>

      {pickerOpen && (
        <Modal
          title="Choose a Hobby Box"
          fictional={false}
          close={() => setPickerOpen(false)}
        >
          <div className="pickerPills" role="group" aria-label="Picker sport filter">
            {(["all", ...catalog.sports] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={sport === key}
                onClick={() => setSport(key)}
              >
                {key === "all" ? "All Sports" : sportLabels[key]}
              </button>
            ))}
          </div>
          <div className="boxPickerGrid">
            {catalog.boxes
              .filter((b) => sport === "all" || b.sport === sport)
              .map((b) => {
                const photo = boxPhotoSrc(b);
                const selected = b.id === box.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    className={"boxPickerTile" + (selected ? " active" : "")}
                    onClick={() => {
                      choose(b.id);
                      setPickerOpen(false);
                    }}
                  >
                    {photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photo}
                        alt={b.setName}
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                    <div>
                      <span className={"sportBadge " + b.sport}>
                        {sportLabels[b.sport]}
                      </span>
                      <b>{b.setName}</b>
                      <small>
                        {b.packsPerBox} packs × {b.cardsPerPack} cards
                      </small>
                      <strong>{usd(b.startingPrices.box)}</strong>
                    </div>
                  </button>
                );
              })}
          </div>
        </Modal>
      )}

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
