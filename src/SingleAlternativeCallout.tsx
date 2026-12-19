import type { Box } from "./boxes";
import { usd } from "./Common";
import type { Opening } from "./session";
import {
  buildEbaySearchUrl,
  formatBeatsBoxes,
  getSingleAlternative,
} from "./singleAlternative";

/** One real card the box money could have bought, shown under the rip verdict. */
export function SingleAlternativeCallout({
  box,
  opening,
}: {
  box: Box;
  opening: Opening;
}) {
  // The comparison is against whole boxes, so it says nothing about a pack.
  const alt =
    box.demo || opening.unit !== "box" ? null : getSingleAlternative(box);
  if (!alt) return null;
  return (
    <aside className="singleAlt" aria-label="Instead of this box">
      <div className="singleAltBody">
        <span className="singleAltLabel">Instead of this box</span>
        <span className="singleAltCard">
          <b>{alt.player}</b> {alt.variant}
          {!alt.sameBox && " · " + alt.setName}
        </span>
        <span className="singleAltStat">
          <strong>~{usd(alt.priceCents)}</strong> ·{" "}
          {formatBeatsBoxes(alt.beatsBoxPct)}
        </span>
      </div>
      <a
        className="singleAltLink"
        href={buildEbaySearchUrl(alt.ebayQuery)}
        target="_blank"
        rel="noopener noreferrer"
      >
        Find on eBay <span aria-hidden="true">↗</span>
      </a>
    </aside>
  );
}
