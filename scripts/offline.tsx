import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { Header } from "../src/Common";
import Simulator from "../src/Simulator";
import Guide from "../src/app/how-it-works/page";
import { product } from "../src/model";
import { importPrices } from "../src/pricing";

declare const DEMO_CSV: string;
declare const TOPPS_CSV: string;
const prices = importPrices(DEMO_CSV, product.cards, "2026-12-18");
const downloads: Record<string, string> = {
  "/prices.csv": DEMO_CSV,
  "/topps-prices-template.csv": TOPPS_CSV,
};
// Adapt local routes and CSV downloads to file:// without a server.
document.addEventListener("click", (event) => {
  const a = (event.target as Element).closest("a");
  const href = a?.getAttribute("href");
  if (!a || !href?.startsWith("/")) return;
  event.preventDefault();
  if (Object.hasOwn(downloads, href)) {
    const link = document.createElement("a");
    link.download = href.slice(1);
    link.href =
      "data:text/csv;charset=utf-8," + encodeURIComponent(downloads[href]);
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
    if (route === "#topps") document.getElementById("topps")?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [route]);
  return (
    <>
      <Header />
      {["#help", "#topps"].includes(route) ? (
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
