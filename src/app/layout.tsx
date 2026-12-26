import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PwaRegister from "@/components/PwaRegister";
import LiveBanner from "@/components/LiveBanner";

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

// Polices du téléphone : aucun téléchargement, affichage immédiat.
const fonts = {
  "--font-display": "Georgia, 'Times New Roman', 'Noto Serif', serif",
  "--font-body": "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
} as CSSProperties;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" style={fonts}>
      <body>
        <Header />
        <LiveBanner />
        {children}
        <Footer />
        <PwaRegister />
      </body>
    </html>
  );
}
