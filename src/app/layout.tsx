import "@fontsource-variable/inter/index.css";
import "@fontsource/barlow-condensed/latin-500.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource-variable/roboto-mono/index.css";
import "./styles.css";
import type { Metadata } from "next";
import { Header } from "../Common";

const title = "Riponomics | Sports Card Pack & Box Simulator";
const socialDescription =
  "Simulate ripping real sports hobby boxes with verified card photos, raw market prices, and instant ROI and chase odds.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://riponomics.vercel.app",
  ),
  title,
  description:
    "Rip simulated hobby boxes across Baseball, Football, Basketball, and Hockey with real verified card photos, SportsCardsPro raw market comps, and live P&L tracking.",
  openGraph: {
    title,
    description: socialDescription,
    type: "website",
    siteName: "Riponomics",
    images: [
      {
        url: "/og-card.png",
        width: 1200,
        height: 630,
        alt: "Riponomics — Real Odds. Real Comps. Rip Before You Buy.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: socialDescription,
    images: ["/og-card.png"],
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
