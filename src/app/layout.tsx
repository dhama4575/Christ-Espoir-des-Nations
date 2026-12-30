"use client";

import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

type Song = { id: string; title: string; artist: string; src: string; cover: string };

const green = "#C9A227";
const clock = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

export default function Lecteur() {
  const audio = useRef<HTMLAudioElement>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [full, setFull] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const wanted = useRef(false);
  const song = songs[index];

  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser();
      const { data } = await sb.from("tracks").select("id,title,artist,audio_path,cover_path")
        .eq("is_published", true).order("created_at", { ascending: false }).limit(100);
      const url = (p: string) => sb.storage.from("media").getPublicUrl(p).data.publicUrl;
      setSongs((data ?? []).map((t: { id: string; title: string; artist: string | null; audio_path: string; cover_path: string | null }) => ({
        id: t.id, title: t.title, artist: t.artist ?? "CEN MUSIC", src: url(t.audio_path),
        cover: t.cover_path ? url(t.cover_path) : "/brand/logo-cen.jpeg",
      })));
    })();
  }, []);

  // Lecture à l'entrée, sinon au premier toucher
  useEffect(() => {
    const a = audio.current;
    if (!a || songs.length === 0 || sessionStorage.getItem("cen-pause")) return;
    const stop = () => {
      window.removeEventListener("click", start);
      window.removeEventListener("touchend", start);
    };
    const start = (e?: Event) => {
      if (e && (e.target as HTMLElement).closest("[data-lecteur], audio, video, input")) return;
      a.play().then(stop).catch(() => {});
    };
    window.addEventListener("click", start);
    window.addEventListener("touchend", start);
    start();
    return stop;
  }, [songs]);

  // Arrête le lecteur si un autre son ou une vidéo démarre
  useEffect(() => {
    const other = (e: Event) => {
      const el = e.target as HTMLMediaElement;
      if (el !== audio.current && !el.muted) audio.current?.pause();
    };
    document.addEventListener("play", other, true);
    return () => document.removeEventListener("play", other, true);
  }, []);

  useEffect(() => {
    if (wanted.current) audio.current?.play().catch(() => {});
    wanted.current = false;
    if (song && "mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: song.title, artist: song.artist, artwork: [{ src: song.cover }] });
    }
  }, [song]);

  useEffect(() => {
    if (!song) return;
    document.body.style.paddingBottom = "84px";
    return () => { document.body.style.paddingBottom = ""; };
  }, [song]);

  if (!song) return null;

  function go(i: number) {
    sessionStorage.removeItem("cen-pause");
    if (i === index) {
      audio.current?.play().catch(() => {});
      return;
    }
    wanted.current = true;
    setTime(0);
    setIndex(i);
  }
  function next() {
    let i = (index + 1) % songs.length;
    if (shuffle && songs.length > 1) i = (index + 1 + Math.floor(Math.random() * (songs.length - 1))) % songs.length;
    go(i);
  }
  const previous = () => go((index - 1 + songs.length) % songs.length);
  function toggle() {
    const a = audio.current;
    if (!a) return;
    if (a.paused) {
      sessionStorage.removeItem("cen-pause");
      a.play().catch(() => {});
    } else {
      sessionStorage.setItem("cen-pause", "1");
      a.pause();
    }
  }

  const playButton = (size: number) => (
    <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Lecture"}
      style={{ width: size, height: size, borderRadius: "50%", background: "#fff", color: "#1b0b3a", fontSize: size / 2.6, flexShrink: 0 }}>
      {playing ? "❚❚" : "▶"}
    </button>
  );

  return (
    <div data-lecteur style={{ color: "#fff" }}>
      <audio ref={audio} src={song.src} preload="metadata"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => {
          if (repeat || songs.length === 1) {
            if (!repeat) return;
            e_restart();
          } else next();
        }} />

      {!full && (
        <div style={{ position: "fixed", left: 8, right: 8, bottom: "calc(env(safe-area-inset-bottom) + 8px)", zIndex: 900, display: "flex", alignItems: "center", gap: 12, padding: 8, borderRadius: 14, background: "#2a1260", boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }}>
          <button type="button" onClick={() => setFull(true)} style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0, textAlign: "left" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={song.cover} alt="" width={48} height={48} style={{ width: 48, height: 48, borderRadius: 8, objectFit: "cover" }} />
            <span style={{ minWidth: 0 }}>
              <span className="block truncate text-sm font-semibold">{song.title}</span>
              <span className="block truncate text-xs" style={{ opacity: 0.7 }}>{song.artist}</span>
            </span>
          </button>
          {playButton(44)}
        </div>
      )}

      {full && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9000, overflowY: "auto", background: "linear-gradient(#4c1d95, #0b0714 60%)", padding: "calc(env(safe-area-inset-top) + 16px) 24px calc(env(safe-area-inset-bottom) + 32px)" }}>
          <div style={{ maxWidth: 420, margin: "0 auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button type="button" onClick={() => setFull(false)} aria-label="Réduire" style={{ fontSize: 28, padding: 8 }}>⌄</button>
              <span className="text-xs" style={{ letterSpacing: 2 }}>CEN MUSIC</span>
              <span style={{ width: 40 }} />
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={song.cover} alt={song.title} style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 12, margin: "16px 0 24px", boxShadow: "0 20px 50px rgba(0,0,0,0.5)" }} />
            <p className="text-2xl font-bold">{song.title}</p>
            <p style={{ opacity: 0.7 }}>{song.artist}</p>
            <input type="range" min={0} max={duration || 0} step={1} value={Math.min(time, duration || 0)} aria-label="Position"
              onChange={(e) => { const v = Number(e.target.value); if (audio.current) audio.current.currentTime = v; setTime(v); }}
              style={{ width: "100%", marginTop: 20, accentColor: green }} />
            <div className="text-xs" style={{ display: "flex", justifyContent: "space-between", opacity: 0.7 }}>
              <span>{clock(time)}</span><span>{clock(duration)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "16px 0 32px", fontSize: 26 }}>
              <button type="button" onClick={() => setShuffle(!shuffle)} aria-label="Aléatoire" style={{ color: shuffle ? green : "#fff" }}>⇄</button>
              <button type="button" onClick={previous} aria-label="Précédent">⏮︎</button>
              {playButton(72)}
              <button type="button" onClick={next} aria-label="Suivant">⏭︎</button>
              <button type="button" onClick={() => setRepeat(!repeat)} aria-label="Répéter" style={{ color: repeat ? green : "#fff" }}>↻</button>
            </div>
            <p className="mb-3 text-sm font-semibold">À écouter</p>
            {songs.map((s, i) => (
              <button key={s.id} type="button" onClick={() => go(i)} style={{ display: "flex", gap: 12, alignItems: "center", width: "100%", textAlign: "left", padding: "8px 0" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.cover} alt="" loading="lazy" style={{ width: 44, height: 44, borderRadius: 6, objectFit: "cover" }} />
                <span style={{ minWidth: 0 }}>
                  <span className="block truncate text-sm" style={{ color: i === index ? green : "#fff" }}>{s.title}</span>
                  <span className="block truncate text-xs" style={{ opacity: 0.6 }}>{s.artist}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  function e_restart() {
    const a = audio.current;
    if (!a) return;
    a.currentTime = 0;
    a.play().catch(() => {});
  }
}
