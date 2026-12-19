import "@fontsource/bitter/latin-700.css";
import "@fontsource/bitter/latin-800.css";
import "@fontsource/bitter/latin-900.css";
import "@fontsource/libre-franklin/latin-400.css";
import "@fontsource/libre-franklin/latin-500.css";
import "@fontsource/libre-franklin/latin-600.css";
import "@fontsource/libre-franklin/latin-700.css";
import "@fontsource/courier-prime/latin-400.css";
import "@fontsource/courier-prime/latin-700.css";
import "./styles.css";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Header } from "../Common";

const title = "Riponomics | Sports Card Pack & Box Simulator";
const socialDescription =
  "Simulate ripping real sports hobby boxes with verified card photos, raw market prices, and instant ROI and chase odds.";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://riponomics.com",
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

export const viewport: Viewport = { themeColor: "#F3ECDD" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        {children}
        <footer>
          <p className="width">
            Every opening is simulated. No purchases, wagering, prizes or
            payouts.
          </p>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
