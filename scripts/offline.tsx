import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { Header } from "../src/Common";
import Simulator from "../src/Simulator";
import Guide from "../src/app/how-it-works/page";
import { product } from "../src/model";
import { importPrices } from "../src/pricing";

/** Every CSV in public/, keyed by its URL. */
declare const DOWNLOADS: Record<string, string>;
const prices = importPrices(
  DOWNLOADS["/prices.csv"],
  product.cards,
  "2026-12-18",
);
// Adapt local routes and CSV downloads to file:// without a server.
document.addEventListener("click", (event) => {
  const a = (event.target as Element).closest("a");
  const href = a?.getAttribute("href");
  if (!a || !href?.startsWith("/")) return;
  event.preventDefault();
  if (Object.hasOwn(DOWNLOADS, href)) {
    const link = document.createElement("a");
    link.download = href.split("/").at(-1)!;
    link.href =
      "data:text/csv;charset=utf-8," + encodeURIComponent(DOWNLOADS[href]);
    link.click();
  } else location.hash = href.split("#")[1] || "help";
});
function App() {
  const [route, go] = useState(location.hash);
  useEffect(() => {
    const change = () => go(location.hash);
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    if (route === "#box") document.getElementById("box")?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [route]);
  return (
    <>
      <Header />
      {["#help", "#box"].includes(route) ? (
        <Guide />
      ) : (
        <Simulator initial={prices} />
      )}
      <footer>
        Every opening is simulated. No purchases, wagering, prizes or payouts.
      </footer>
    </>
  );
}
createRoot(document.getElementById("app")!).render(<App />);
