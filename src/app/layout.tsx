import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Christ Espoir des Nations (CEN)",
  description: "Plateforme numérique des Ministères Christ Espoir des Nations.",
};
export const viewport: Viewport = { themeColor: "#1A0B2E" };

const fonts = {
  "--font-display": "'Playfair Display', Georgia, serif",
  "--font-body": "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
} as CSSProperties;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" style={fonts}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Inter:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
