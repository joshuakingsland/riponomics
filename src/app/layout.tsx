import "@fontsource-variable/inter/index.css";
import "@fontsource/barlow-condensed/latin-500.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource-variable/roboto-mono/index.css";
import "./styles.css";
import type { Metadata } from "next";
import { Header } from "../Common";

export const metadata: Metadata = {
  title: "Riponomics | Sports Card Pack & Box Simulator",
  description:
    "Rip simulated hobby boxes across Baseball, Football, Basketball, and Hockey with real verified card photos, SportsCardsPro raw market comps, and live P&L tracking.",
  openGraph: {
    title: "Riponomics | Sports Card Pack & Box Simulator",
    description:
      "Simulate ripping 11 real sports hobby boxes with verified card photos, live raw market prices, and instant ROI / chase odds.",
    type: "website",
    siteName: "Riponomics",
  },
  twitter: {
    card: "summary_large_image",
    title: "Riponomics | Sports Card Pack & Box Simulator",
    description:
      "Rip 11 real sports hobby boxes with verified card photos, live market prices, and instant P&L.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        {children}
        <footer>
          Every opening is simulated. No purchases, wagering, prizes or payouts.
        </footer>
      </body>
    </html>
  );
}
