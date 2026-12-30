import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { Playfair_Display } from "next/font/google";
import "./globals.css";import "./design.css"; import "./design.css"; import "./design.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PwaRegister from "@/components/PwaRegister";
import LiveBanner from "@/components/LiveBanner";
import Lecteur from "@/components/Lecteur";

// Police des titres : élégante, chargée une seule fois depuis notre propre site.
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display", display: "swap" });

const TITLE = "Christ Espoir des Nations (CEN)";
const DESCRIPTION =
  "Plateforme numérique des Ministères Christ Espoir des Nations : églises, cultes en direct, prédications et communications officielles.";

export const metadata: Metadata = {
  metadataBase: new URL("https://christ-espoir-des-nations.vercel.app"),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "CEN",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
  appleWebApp: { capable: true, title: "CEN", statusBarStyle: "default" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: "Christ Espoir des Nations",
    locale: "fr_FR",
    type: "website",
    images: [{ url: "/themes/sacerdoce-royaute-2027-2029.jpeg", width: 1080, height: 710, alt: "Sacerdoce et Royauté 2027-2029" }],
  },
};
export const viewport: Viewport = { themeColor: "#5B21B6" };

// Texte courant : police du téléphone, affichage immédiat.
const fonts = {
  "--font-body": "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
} as CSSProperties;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={playfair.variable} style={fonts}>
      <body>
        <Header />
        <LiveBanner />
        {children}
        <Footer />
        <PwaRegister />
        <Lecteur />
      </body>
    </html>
  );
}
