"use client";

import { useEffect, useState } from "react";

// Vidéo d'ambiance : seulement sur grand écran avec une connexion correcte.
export default function HeroVideo({ src, poster }: { src: string; poster: string }) {
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 768px)").matches;
    const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slow = c?.saveData === true || /(^|-)(2g|3g)$/.test(c?.effectiveType ?? "");
    setOk(!reduce && !mobile && !slow);
  }, []);

  if (!ok) return null;
  return (
    <video
      className="absolute inset-0 -z-10 h-full w-full object-cover"
      src={src} poster={poster} autoPlay muted loop playsInline preload="metadata" aria-hidden
    />
  );
}
