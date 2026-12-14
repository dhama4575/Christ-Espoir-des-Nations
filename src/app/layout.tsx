import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Christ Espoir des Nations (CEN)",
  description: "Plateforme numérique des Ministères Christ Espoir des Nations.",
};
export const viewport: Viewport = { themeColor: "#FFFFFF" };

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
        {children}
        <Footer />
      </body>
    </html>
  );
}
