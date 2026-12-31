"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const MENU = [
  { href: "/", icon: "🏠", label: "Accueil" },
  { href: "/eglises", icon: "⛪", label: "Églises" },
  { href: "/music", icon: "🎵", label: "Musique" },
  { href: "/direct", icon: "🎥", label: "Cultes" },
];

export default function Template({ children }: { children: React.ReactNode }) {
  const [src, setSrc] = useState("");
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    // La musique attend que le visiteur appuie sur lecture
    if (!sessionStorage.getItem("cen-visite")) {
      sessionStorage.setItem("cen-visite", "1");
      sessionStorage.setItem("cen-pause", "1");
    }
    const click = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      if (!(el instanceof HTMLImageElement)) return;
      if (el.closest("header, nav, footer, button, label, [data-lecteur], [data-zoom]")) return;
      e.preventDefault();
      e.stopPropagation();
      window.history.pushState({ zoom: true }, "");
      setSrc(el.currentSrc || el.src);
    };
    const back = () => setSrc("");
    window.addEventListener("click", click, true);
    window.addEventListener("popstate", back);
    return () => {
      window.removeEventListener("click", click, true);
      window.removeEventListener("popstate", back);
    };
  }, []);

  const close = () => window.history.back();
  const retour = () => (window.history.length > 1 ? router.back() : router.push("/"));

  return (
    <>
      
