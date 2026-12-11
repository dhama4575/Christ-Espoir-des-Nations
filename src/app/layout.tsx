import type { Metadata, Viewport } from "next";
import { Cinzel, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const display = Cinzel({ subsets: ["latin"], variable: "--font-display" });
const body = Cormorant_Garamond({ subsets: ["latin"], weight: ["400","500","600"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Christ Espoir des Nations (CEN)",
  description: "Plateforme numérique des Ministères Christ Espoir des Nations.",
};
export const viewport: Viewport = { themeColor: "#0B0A0A" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${display.variable} ${body.variable}`}>
      <body><Header />{children}<Footer /></body>
    </html>
  );
}
