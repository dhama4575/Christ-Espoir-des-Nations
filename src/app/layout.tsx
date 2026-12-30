import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./design.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PwaRegister from "@/components/PwaRegister";
import LiveBanner from "@/components/LiveBanner";
import Lecteur from "@/components/Lecteur";

// Une seule police pour tout le site, professionnelle et lisible.
const police = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-display", display: "swap" });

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
    images: [{ url: "/themes/sacerdoce-royaute-2027-2029.jpeg", width: 1080, height: 710, alt: "Sacerdoce et Royauté 2027-2028" }],
  },
};
export const viewport: Viewport = { themeColor: "#5B21B6" };

const fonts = {
  "--font-body": "var(--font-display), system-ui, sans-serif",
} as CSSProperties;

// Titres sans gras.
const styleTitres = `
body { font-family: var(--font-body); }
h1, h2 { font-family: var(--font-display) !important; font-weight: 500 !important; letter-spacing: -0.02em !important; }
h3, .font-display { font-family: var(--font-display) !important; font-weight: 500 !important; }
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={police.variable} style={fonts}>
      <body>
        <style>{styleTitres}</style>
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
