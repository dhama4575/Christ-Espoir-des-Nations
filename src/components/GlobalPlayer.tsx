"use client";

import { useEffect, useState } from "react";
import { usePlayer, toggle, next, prev, seek, setVolume, toggleMute, toggleShuffle, cycleRepeat, jump, close } from "@/lib/player";

const D = {
  play: "M8 5.5v13l11-6.5z", pause: "M8 5v14M16 5v14", prev: "M18 6l-9 6 9 6zM6 5v14", next: "M6 6l9 6-9 6zM18 5v14",
  shuffle: "M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5", repeat: "M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3",
  down: "M6 9l6 6 6-6", x: "M6 6l12 12M18 6L6 18", sound: "M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6", mute: "M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6",
};
const Icon = ({ n, s = 22 }: { n: keyof typeof D; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={n === "play" ? "currentColor" : "none"} stroke="currentColor" strokeWidth={n === "pause" ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={D[n]} /></svg>
);
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const btn = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full ";

export default function GlobalPlayer() {
  const p = usePlayer();
  const [open, setOpen] = useState(false);
  const t = p.queue[p.index];

  // Un autre son démarre sur une page (vidéo, prédication) : la musique se met en pause.
  useEffect(() => {
    const other = (e: Event) => {
      const m = e.target as HTMLMediaElement;
      if (m.parentElement === document.body || m.muted) return;
      document.querySelectorAll<HTMLAudioElement>("body > audio").forEach((a) => a.pause());
    };
    document.addEventListener("play", other, true);
    return () => document.removeEventListener("play", other, true);
  }, []);

  if (!t) return null;

  const cover = (size: string) => t.cover_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={t.cover_url} alt="" className={size + " shrink-0 rounded-2xl object-cover"} />
  ) : (
    <span className={size + " flex shrink-0 items-center justify-center rounded-2xl bg-[#5B21B6] text-xs font-bold text-[#F0D77A]"}>CEN</span>
  );
  const playButton = (size: string) => (
    <button type="button" onClick={toggle} aria-label={p.playing ? "Pause" : "Lecture"} className={size + " flex shrink-0 items-center justify-center rounded-full bg-white text-[#1e0b45] " + (p.loading ? "animate-pulse" : "")}>
      <Icon n={p.playing ? "pause" : "play"} />
    </button>
  );
  const bar = (
    <input type="range" min={0} max={p.duration || 0} value={Math.min(p.time, p.duration || 0)} onChange={(e) => seek(Number(e.target.value))} aria-label="Progression" className="h-1 w-full accent-[#F0D77A]" />
  );
  const info = p.error ? "Lecture impossible : touchez pour réessayer" : p.loading && p.playing ? "Chargement..." : t.artist ?? "CEN MUSIC";

  return (
    <div data-lecteur data-zoom>
           <style>{"body > footer { padding-bottom: 180px !important; } [data-lecteur] > div[style*='left: 8px'] { display: none !important; }"}</style>
      {!open && (
        <div className="fixed inset-x-2 mx-auto max-w-xl rounded-2xl bg-[#1e0b45]/95 p-2 text-white shadow-2xl backdrop-blur" style={{ bottom: "calc(env(safe-area-inset-bottom) + 70px)", zIndex: 860 }}>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setOpen(true)} aria-label="Agrandir le lecteur" className="flex min-w-0 grow items-center gap-3 text-left">
              {cover("h-12 w-12")}
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{t.title}</span>
                <span className="block truncate text-xs text-white/60">{info}</span>
              </span>
            </button>
            <button type="button" onClick={prev} aria-label="Précédent" className={btn}><Icon n="prev" /></button>
            {playButton("h-11 w-11")}
            <button type="button" onClick={() => next(false)} aria-label="Suivant" className={btn}><Icon n="next" /></button>
          </div>
          <div className="px-1">{bar}</div>
        </div>
      )}
      {open && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 overflow-y-auto bg-gradient-to-b from-[#3b0f8c] to-[#0f0a1f] text-white" style={{ zIndex: 900 }}>
          <div className="mx-auto max-w-md px-5 pb-10" style={{ paddingTop: "calc(env(safe-area-inset-top) + 12px)" }}>
            <div className="flex justify-between">
              <button type="button" onClick={() => setOpen(false)} aria-label="Réduire" className={btn + "bg-white/10"}><Icon n="down" /></button>
              <button type="button" onClick={() => { setOpen(false); close(); }} aria-label="Fermer le lecteur" className={btn + "bg-white/10"}><Icon n="x" /></button>
            </div>
            <div className="my-6 flex justify-center">{cover("aspect-square w-full max-w-[320px]")}</div>
            <p className="text-2xl font-extrabold">{t.title}</p>
            <p className="mb-4 text-white/60">{info}</p>
            {bar}
            <div className="flex justify-between text-xs tabular-nums text-white/60"><span>{fmt(p.time)}</span><span>{fmt(p.duration)}</span></div>
            <div className="mt-4 flex items-center justify-between">
              <button type="button" onClick={toggleShuffle} aria-label="Aléatoire" aria-pressed={p.shuffle} className={btn + (p.shuffle ? "text-[#F0D77A]" : "text-white/60")}><Icon n="shuffle" /></button>
              <button type="button" onClick={prev} aria-label="Précédent" className={btn}><Icon n="prev" s={28} /></button>
              {playButton("h-16 w-16")}
              <button type="button" onClick={() => next(false)} aria-label="Suivant" className={btn}><Icon n="next" s={28} /></button>
              <button type="button" onClick={cycleRepeat} aria-label="Répétition" className={btn + "relative " + (p.repeat !== "off" ? "text-[#F0D77A]" : "text-white/60")}>
                <Icon n="repeat" />{p.repeat === "one" && <span className="absolute right-1 top-1 text-[10px] font-bold">1</span>}
              </button>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <button type="button" onClick={toggleMute} aria-label="Couper le son" className={btn}><Icon n={p.muted ? "mute" : "sound"} /></button>
              <input type="range" min={0} max={1} step={0.05} value={p.muted ? 0 : p.volume} onChange={(e) => setVolume(Number(e.target.value))} aria-label="Volume" className="h-1 w-full accent-[#F0D77A]" />
            </div>
            <p className="mb-2 mt-8 text-sm font-bold">File d’attente</p>
            <ol>
              {p.queue.map((x, i) => (
                <li key={x.id}>
                  <button type="button" onClick={() => jump(i)} className={"w-full rounded-xl px-3 py-3 text-left text-sm " + (i === p.index ? "bg-white/10 font-bold text-[#F0D77A]" : "text-white/80")}>
                    {i + 1}. {x.title}{x.artist ? " · " + x.artist : ""}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
