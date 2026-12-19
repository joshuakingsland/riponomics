import { useEffect, useMemo, useState } from "react";
import { catalog, type Box } from "./boxes";
import { cardTypeWithRun } from "./cardType";
import { Modal, usd } from "./Common";
import { isPlainBase, sortOpeningCards, type RankedPull } from "./Results";
import type { Opening } from "./session";
import {
  renderShareCard,
  shareCardBlob,
  shareCardDataUrl,
  shareStats,
  SHARE_HEIGHT,
  SHARE_WIDTH,
} from "./shareCardCanvas";

function siteUrl() {
  // Next inlines the variable. The standalone file has no `process` at all.
  try {
    const configured = process.env.NEXT_PUBLIC_SITE_URL;
    if (configured) return configured;
  } catch {}
  const { origin } = window.location;
  return origin.startsWith("http") ? origin : "https://riponomics.vercel.app";
}

// X allows 280 characters and counts any link as 23 plus a space.
const POST_LIMIT = 250;

export function postText(box: Box, opening: Opening, best: RankedPull | undefined) {
  const s = shareStats(opening);
  const head =
    `Simulated rip: ${box.setName} ${opening.unit === "box" ? box.format : "pack"}\n\n` +
    `Spent ${s.spent}\nGross value ${s.gross}\nNet proceeds ${s.netProceeds}\nProfit / loss ${s.profitLoss} (ROI ${s.roi})`;
  if (!best) return head;
  const value = best.price ? ` (${usd(best.price.cents)})` : "";
  const name = `${best.card.player} ${cardTypeWithRun(box, best.card)}`;
  // The most valuable card can be a plain base card, which is not a hit.
  const label = isPlainBase(best.card) ? "\n\nTop pull: " : "\n\nTop hit: ";
  const room = POST_LIMIT - head.length - label.length - value.length;
  return (
    head +
    label +
    (name.length > room ? name.slice(0, room - 3).trimEnd() + "..." : name) +
    value
  );
}

export function ShareRipModal({
  opening,
  close,
}: {
  opening: Opening;
  close: () => void;
}) {
  const box = catalog.bySku(opening.sku);
  const pulls = useMemo(() => sortOpeningCards(opening, box), [opening, box]);
  const [image, setImage] = useState<{ url: string; blob: Blob } | null>(null);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let stale = false;
    (async () => {
      try {
        const canvas = await renderShareCard({ box, opening, pulls });
        const blob = await shareCardBlob(canvas);
        if (!stale) setImage({ url: shareCardDataUrl(canvas), blob });
      } catch {
        if (!stale) setFailed(true);
      }
    })();
    return () => {
      stale = true;
    };
  }, [box, opening, pulls]);

  function download() {
    if (!image) return;
    const href = URL.createObjectURL(image.blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `riponomics-${box.id}-rip.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 10000);
  }
  async function copy() {
    if (!image) return;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": image.blob }),
      ]);
      setStatus("Copied!");
    } catch {
      setStatus("This browser can't copy images. Use Download PNG instead.");
    }
  }

  const { spent, gross, netProceeds, profitLoss, roi } = shareStats(opening);
  // Encode spaces as %20: some X apps show a "+" literally.
  const intent =
    "https://x.com/intent/tweet?text=" +
    encodeURIComponent(postText(box, opening, pulls[0])) +
    "&url=" +
    encodeURIComponent(siteUrl());

  return (
    <Modal title="Share rip" fictional={box.demo} close={close}>
      <div className="sharePreview" style={{ aspectRatio: "4 / 5", width: "min(100%, 48vh)", marginInline: "auto" }} aria-busy={!image && !failed}>
        {image ? (
          // A generated data URL has nothing for the Next image server to do.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.url}
            width={SHARE_WIDTH}
            height={SHARE_HEIGHT}
            alt={`${box.setName} rip. Spent ${spent}, gross value ${gross}, net proceeds ${netProceeds}, profit / loss ${profitLoss}, ROI ${roi}.`}
          />
        ) : (
          <p role={failed ? "alert" : undefined}>
            {failed
              ? "The image could not be created in this browser."
              : "Drawing receipt"}
          </p>
        )}
      </div>
      <div className="shareActions">
        <button
          type="button"
          className="primary"
          disabled={!image}
          onClick={download}
        >
          Download PNG
        </button>
        <button
          type="button"
          className="outline"
          disabled={!image}
          onClick={copy}
        >
          Copy image
        </button>
        <a
          className="outline"
          href={intent}
          target="_blank"
          rel="noopener noreferrer"
        >
          Post on X
        </a>
      </div>
      <p className="shareStatus" role="status">
        {status}
      </p>
    </Modal>
  );
}
