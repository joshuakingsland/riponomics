import "@fontsource-variable/inter/index.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "@fontsource/lobster/latin.css";
import "@fontsource-variable/roboto-mono/index.css";
import "./styles.css";
import { Header } from "../Common";
export const metadata = {
  title: "Riponomics | Sports card simulator",
  description:
    "Explore the 2026 Topps Series 1 checklist, simulated packs and estimated chase odds.",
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
