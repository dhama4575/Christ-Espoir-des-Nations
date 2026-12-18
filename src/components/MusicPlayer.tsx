"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type Track = {
  id: string; title: string; artist: string | null; audio_url: string; cover_url: string | null;
  album: string | null; album_id: string | null; category: string; church: string | null;
};
export type Album = { id: string; title: string; artist: string | null; cover_url: string | null };
export type Playlist = { id: string; title: string; description: string | null; track_ids: string[] };

const CATS = [
  { key: "louange", label: "Louange" },
  { key: "adoration", label: "Adoration" },
  { key: "musique_chretienne", label: "Musiques chrétiennes" },
  { key: "chorale", label: "Chorales" },
  { key: "production", label: "Productions du ministère" },
];
const CAT_LABEL: Record<string, string> = Object.fromEntries(CATS.map((c) => [c.key, c.label]));

function fmt(s: number): string {
  if (!isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function Cover({ url, size }: { url: string | null; size: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" loading="lazy" className={size + " shrink-0 rounded-lg object-cover"} />
  ) : (
    <div className={size + " flex shrink-0 items-center justify-center rounded-lg bg-bordeaux text-2xl text-[#F0D77A]"}>♪</div>
  );
}

export default function MusicPlayer({ tracks, albums, playlists }: { tracks: Track[]; albums: Album[]; playlists: Playlist[] }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [cat, setCat] = useState("all");
  const [albumId, setAlbumId] = useState("all");
  const [playlistId, setPlaylistId] = useState("all");
  const [queue, setQueue] = useState<string[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [volume, setVolume] = useState(0.9);

  const byId = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);

  const list = useMemo(() => {
    let l: Track[] = tracks;
    if (playlistId !== "all") {
      const p = playlists.find((x) => x.id === playlistId);
      l = (p?.track_ids ?? []).map((id) => byId.get(id)).filter((t): t is Track => Boolean(t));
    }
    if (cat !== "all") l = l.filter((t) => t.category === cat);
    if (albumId !== "all") l = l.filter((t) => t.album_id === albumId);
    return l;
  }, [tracks, playlists, byId, cat, albumId, playlistId]);

  const track = current ? byId.get(current) ?? null : null;

  useEffect(() => {
    const a = audio.current;
    if (!a || !track) return;
    a.src = track.audio_url;
    a.play().catch(() => setPlaying(false));
  }, [track]);

  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);

  function playTrack(id: string) {
    setQueue(list.map((t) => t.id));
    if (id === current) {
      toggle();
      return;
    }
    setCurrent(id);
  }

  function toggle() {
    const a = audio.current;
    if (!a) return;
    if (!current) {
      if (list[0]) {
        setQueue(list.map((t) => t.id));
        setCurrent(list[0].id);
      }
      return;
    }
    if (a.paused) a.play().catch(() => setPlaying(false));
    else a.pause();
  }

  function move(step: number) {
    if (!current || queue.length === 0) return;
    const i = queue.indexOf(current);
    const n = (i + step + queue.length) % queue.length;
    setCurrent(queue[n]);
  }

  function prev() {
    const a = audio.current;
    if (a && a.currentTime > 3) a.currentTime = 0;
    else move(-1);
  }

  useEffect(() => {
    if (!track || typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist ?? "CEN MUSIC",
      album: track.album ?? "Christ Espoir des Nations",
      artwork: track.cover_url ? [{ src: track.cover_url }] : [],
    });
    navigator.mediaSession.setActionHandler("play", () => audio.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => audio.current?.pause());
    navigator.mediaSession.setActionHandler("previoustrack", () => prev());
    navigator.mediaSession.setActionHandler("nexttrack", () => move(1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track]);

  const chip = (active: boolean) => (active ? "btn-gold" : "btn-outline") + " px-4 py-2 text-xs";
  const field = "w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <div className={track ? "pb-36" : ""}>
      <div className="card space-y-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setCat("all")} className={chip(cat === "all")}>Tout</button>
          {CATS.map((c) => (
            <button key={c.key} type="button" onClick={() => setCat(c.key)} className={chip(cat === c.key)}>{c.label}</button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <select value={albumId} onChange={(e) => setAlbumId(e.target.value)} className={field} aria-label="Album">
            <option value="all">Tous les albums</option>
            {albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
          <select value={playlistId} onChange={(e) => setPlaylistId(e.target.value)} className={field} aria-label="Playlist">
            <option value="all">Toutes les playlists</option>
            {playlists.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
      </div>

      {list.length === 0 && (
        <p className="placeholder-note mt-8">
          {tracks.length === 0 ? "Aucun morceau publié pour le moment." : "Aucun morceau pour cette sélection."}
        </p>
      )}

      <ul className="mt-8 space-y-3">
        {list.map((t) => {
          const on = t.id === current;
          return (
            <li key={t.id}>
              <button type="button" onClick={() => playTrack(t.id)}
                className={"card flex w-full items-center gap-4 p-4 text-left transition hover:-translate-y-0.5 " + (on ? "ring-2 ring-gold" : "")}>
                <Cover url={t.cover_url} size="h-16 w-16" />
                <span className="min-w-0 grow">
                  <span className="block truncate text-lg text-gold-light">{t.title}</span>
                  <span className="block truncate text-sm text-ivory/70">
                    {t.artist ?? ""}{t.artist && t.album ? " · " : ""}{t.album ?? ""}
                  </span>
                  <span className="block text-xs text-ivory/50">{CAT_LABEL[t.category] ?? t.category}{t.church ? " · " + t.church : ""}</span>
                </span>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bordeaux text-white">
                  {on && playing ? "❚❚" : "▶"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <audio
        ref={audio} preload="none"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onEnded={() => move(1)}
      />

      {track && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/40 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-glow backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center gap-4">
            <Cover url={track.cover_url} size="h-14 w-14" />
            <div className="min-w-0 grow">
              <p className="truncate font-semibold text-gold-light">{track.title}</p>
              <p className="truncate text-xs text-ivory/70">{track.artist ?? "CEN MUSIC"}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="w-9 text-xs tabular-nums text-ivory/60">{fmt(time)}</span>
                <input
                  type="range" min={0} max={dur || 0} step={1} value={Math.min(time, dur || 0)} aria-label="Progression"
                  onChange={(e) => { if (audio.current) audio.current.currentTime = Number(e.target.value); }}
                  className="h-1 grow accent-[#5B21B6]"
                />
                <span className="w-9 text-right text-xs tabular-nums text-ivory/60">{fmt(dur)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={prev} aria-label="Précédent" className="h-10 w-10 rounded-full border border-bordeaux/40 text-bordeaux">⏮</button>
              <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Lecture"} className="h-12 w-12 rounded-full bg-bordeaux text-white">{playing ? "❚❚" : "▶"}</button>
              <button type="button" onClick={() => move(1)} aria-label="Suivant" className="h-10 w-10 rounded-full border border-bordeaux/40 text-bordeaux">⏭</button>
            </div>
            <label className="hidden items-center gap-2 sm:flex">
              <span className="text-xs text-ivory/60">Volume</span>
              <input type="range" min={0} max={1} step={0.05} value={volume} aria-label="Volume"
                onChange={(e) => setVolume(Number(e.target.value))} className="w-24 accent-[#5B21B6]" />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
