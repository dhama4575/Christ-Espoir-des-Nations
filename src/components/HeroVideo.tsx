"use client";

import { useEffect, useState } from "react";

// Vidéo d'ambiance : seulement si l'appareil le permet (pas d'économie de données, pas de connexion très lente).
export default function HeroVideo({ src, poster }: { src: string; poster: string }) {
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slow = c?.saveData === true || /(^|-)2g$/.test(c?.effectiveType ?? "");
    setOk(!reduce && !slow);
  }, []);

  if (!ok) return null;
  return (
    <video
      className="absolute inset-0 -z-10 h-full w-full object-cover"
      src={src} poster={poster} autoPlay muted loop playsInline preload="metadata" aria-hidden
    />
  );
}
