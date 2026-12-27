"use client";

import { useEffect, useRef, useState } from "react";

export type Slide = { src: string; alt: string; caption?: string | null };

export default function HomeCarousel({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const startX = useRef<number | null>(null);
  const n = slides.length;

  useEffect(() => {
    if (n < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 5000);
    return () => clearInterval(t);
  }, [n, paused]);

  if (n === 0) return null;
  const go = (step: number) => setI((v) => (v + step + n) % n);

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-gold/40 bg-ink-soft shadow-glow"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { startX.current = e.touches[0].clientX; setPaused(true); }}
      onTouchEnd={(e) => {
        const x = startX.current;
        startX.current = null;
        if (x !== null) {
          const dx = e.changedTouches[0].clientX - x;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }
        setPaused(false);
      }}
    >
      <div className="flex transition-transform duration-700 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
        {slides.map((s, k) => (
          <figure key={k} className="w-full shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.src} alt={s.alt} loading={k === 0 ? "eager" : "lazy"} className="h-[min(70vh,520px)] w-full object-contain" />
            {s.caption && <figcaption className="bg-white px-5 py-3 text-center text-sm text-ivory/80">{s.caption}</figcaption>}
          </figure>
        ))}
      </div>
      {n > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label="Image précédente"
            className="absolute left-3 top-1/2 h-10 w-10 -translate-y-1/2 rounded-full bg-white/90 text-bordeaux shadow">‹</button>
          <button type="button" onClick={() => go(1)} aria-label="Image suivante"
            className="absolute right-3 top-1/2 h-10 w-10 -translate-y-1/2 rounded-full bg-white/90 text-bordeaux shadow">›</button>
          <div className="absolute bottom-14 left-0 right-0 flex justify-center gap-2">
            {slides.map((_, k) => (
              <button key={k} type="button" onClick={() => setI(k)} aria-label={`Image ${k + 1}`}
                className={"h-2.5 rounded-full transition-all " + (k === i ? "w-6 bg-gold" : "w-2.5 bg-white/80")} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
