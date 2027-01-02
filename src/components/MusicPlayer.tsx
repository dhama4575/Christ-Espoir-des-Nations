"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

export type Track = {
  id: string; title: string; artist: string | null; audio_url: string; cover_url: string | null;
  album: string | null; album_id: string | null; category: string; church: string | null;
};
export type Album = { id: string; title: string; artist: string | null; cover_url: string | null };
export type Playlist = { id: string; title: string; description: string | null; track_ids: string[] };

const CATS = [
  { key: "all", label: "Tout" },
  { key: "louange", label: "Louange" },
  { key: "adoration", label: "Adoration" },
  { key: "musique_chretienne", label: "Musiques chrétiennes" },
  { key: "chorale", label: "Chorales" },
  { key: "production", label: "Productions du ministère" },
];
const VIEWS = [
  { key: "titres", label: "Titres" },
  { key: "nouveautes", label: "Nouveautés" },
  { key: "singles", label: "Singles" },
  { key: "albums", label: "Albums" },
  { key: "artistes", label: "Artistes" },
];

const ICONS = {
  play: "M8 5.5v13l11-6.5z",
  pause: "M8 5v14M16 5v14",
  prev: "M18 6l-9 6 9 6zM6 5v14",
  next: "M6 6l9 6-9 6zM18 5v14",
  shuffle: "M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5",
  repeat: "M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3",
  note: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  share: "M4 12v8h16v-8M12 15V3M7 8l5-5 5 5",
};

function Icon({ name, size = 22 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor" strokeWidth={name === "pause" ? 3 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

function Cover({ url, size }: { url: string | null; size: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" loading="lazy" className={size + " shrink-0 rounded-xl object-cover"} />
  ) : (
    <span className={size + " flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#5B21B6] to-[#1e0b45] text-[#F0D77A]"}>
      <Icon name="note" />
    </span>
  );
}

function fmt(s: number): string {
  if (!isFinite(s) || s < 0) return "0:00";
  return `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
}

export default function MusicPlayer({ tracks, albums, playlists }: { tracks: Track[]; albums: Album[]; playlists: Playlist[] }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [view, setView] = useState("titres");
  const [cat, setCat] = useState("all");
  const [albumId, setAlbumId] = useState("all");
  const [artist, setArtist] = useState("all");
  const [playlistId, setPlaylistId] = useState("all");
  const [queue, setQueue] = useState<string[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [err, setErr] = useState(false);
  const [volume, setVolume] = useState(1);

  const byId = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
  const artists = useMemo(() => Array.from(new Set(tracks.map((t) => t.artist ?? ""))).filter(Boolean).sort(), [tracks]);

  const list = useMemo(() => {
    let l: Track[] = tracks;
    if (playlistId !== "all") {
      const p = playlists.find((x) => x.id === playlistId);
      l = (p?.track_ids ?? []).map((id) => byId.get(id)).filter((t): t is Track => Boolean(t));
    }
    if (cat !== "all") l = l.filter((t) => t.category === cat);
    if (albumId !== "all") l = l.filter((t) => t.album_id === albumId);
    if (artist !== "all") l = l.filter((t) => t.artist === artist);
    if (view === "singles") l = l.filter((t) => !t.album_id);
    if (view === "nouveautes") l = l.slice(0, 10);
    return l;
  }, [tracks, playlists, byId, cat, albumId, artist, playlistId, view]);

  const track = current ? byId.get(current) ?? null : null;

  useEffect(() => {
    const a = audio.current;
    if (!a || !track) return;
    setErr(false);
    setTime(0);
    setDur(0);
    a.src = track.audio_url;
    a.play().catch(() => setPlaying(false));
  }, [track]);

  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);

  function ouvrir(v: string) {
    setView(v);
    setAlbumId("all");
    setArtist("all");
    setPlaylistId("all");
  }

  function playTrack(id: string) {
    setQueue(list.map((t) => t.id));
    if (id === current) toggle();
    else setCurrent(id);
  }

  function toggle() {
    const a = audio.current;
    if (!a) return;
    if (!current) {
      if (list[0]) playTrack(list[0].id);
      return;
    }
    if (a.paused) a.play().catch(() => setPlaying(false));
    else a.pause();
  }

  function move(step: number) {
    if (!current || queue.length === 0) return;
    const i = queue.indexOf(current);
    const jump = shuffle && step > 0 && queue.length > 1 ? 1 + Math.floor(Math.random() * (queue.length - 1)) : step;
    setCurrent(queue[(i + jump + queue.length) % queue.length]);
  }

  function prev() {
    const a = audio.current;
    if (a && a.currentTime > 3) a.currentTime = 0;
    else move(-1);
  }

  function ended() {
    const a = audio.current;
    if (repeat && a) {
      a.currentTime = 0;
      a.play().catch(() => setPlaying(false));
    } else move(1);
  }

  function partager(t: Track) {
    const texte = `Écoute « ${t.title} » sur CEN MUSIC : ${window.location.origin}/music/${t.id}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texte)}`, "_blank", "noopener");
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
  }, [track, queue, shuffle]);

  const chip = (on: boolean) => "shrink-0 rounded-full px-4 py-2 text-xs font-semibold " + (on ? "bg-[#F0D77A] text-[#1e0b45]" : "bg-white/10 text-white");
  const round = (on: boolean) => "flex h-10 w-10 shrink-0 items-center justify-center rounded-full " + (on ? "text-[#F0D77A]" : "text-white/80");
  const grille = (view === "albums" && albumId === "all") || (view === "artistes" && artist === "all");
  const filtre = albumId !== "all" ? albums.find((a) => a.id === albumId)?.title : artist !== "all" ? artist : null;

  return (
    <div data-lecteur className={track ? "pb-44" : ""}>
      <div className="rounded-3xl bg-gradient-to-b from-[#3b0f8c] via-[#1e0b45] to-[#0f0a1f] p-4 text-white shadow-2xl">
        <div className="flex gap-5 overflow-x-auto border-b border-white/10">
          {VIEWS.map((v) => (
            <button key={v.key} type="button" onClick={() => ouvrir(v.key)}
              className={"shrink-0 border-b-2 pb-3 text-sm font-bold " + (view === v.key ? "border-[#F0D77A] text-white" : "border-transparent text-white/50")}>{v.label}</button>
          ))}
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {CATS.map((c) => <button key={c.key} type="button" onClick={() => setCat(c.key)} className={chip(cat === c.key)}>{c.label}</button>)}
        </div>

        {playlists.length > 0 && view === "titres" && (
          <select value={playlistId} onChange={(e) => setPlaylistId(e.target.value)} aria-label="Playlist" className="mt-2 w-full rounded-full bg-white/10 px-4 py-3 text-sm text-white">
            <option className="text-black" value="all">Toutes les playlists</option>
            {playlists.map((p) => <option className="text-black" key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        )}

        {grille ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {view === "albums" && albums.map((a) => (
              <button key={a.id} type="button" onClick={() => setAlbumId(a.id)} className="text-left">
                <Cover url={a.cover_url} size="aspect-square w-full" />
                <span className="mt-2 block truncate text-sm font-bold">{a.title}</span>
                <span className="block truncate text-xs text-white/60">{a.artist ?? "CEN MUSIC"}</span>
              </button>
            ))}
            {view === "artistes" && artists.map((n) => (
              <button key={n} type="button" onClick={() => setArtist(n)} className="text-center">
                <Cover url={tracks.find((t) => t.artist === n && t.cover_url)?.cover_url ?? null} size="aspect-square w-full !rounded-full" />
                <span className="mt-2 block truncate text-sm font-bold">{n}</span>
              </button>
            ))}
            {((view === "albums" && albums.length === 0) || (view === "artistes" && artists.length === 0)) && (
              <p className="col-span-full py-8 text-center text-sm text-white/60">Rien à afficher pour le moment.</p>
            )}
          </div>
        ) : (
          <>
            {filtre && <button type="button" onClick={() => { setAlbumId("all"); setArtist("all"); }} className="mt-4 text-sm font-bold text-[#F0D77A]">‹ {filtre}</button>}
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm text-white/60">{list.length} titre{list.length > 1 ? "s" : ""}</span>
              <div className="flex items-center gap-2">
                <button type="button" aria-label="Aléatoire" aria-pressed={shuffle} onClick={() => setShuffle(!shuffle)} className={round(shuffle)}><Icon name="shuffle" /></button>
                <button type="button" aria-label="Répéter" aria-pressed={repeat} onClick={() => setRepeat(!repeat)} className={round(repeat)}><Icon name="repeat" /></button>
                <button type="button" aria-label="Tout lire" onClick={() => list[0] && playTrack(list[0].id)} className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F0D77A] text-[#1e0b45]"><Icon name="play" size={26} /></button>
              </div>
            </div>
            {list.length === 0 && <p className="py-8 text-center text-sm text-white/60">Aucun morceau pour le moment.</p>}
            <ul className="mt-3">
              {list.map((t) => (
                <li key={t.id} className={"flex items-center rounded-2xl " + (t.id === current ? "bg-white/10" : "")}>
                  <button type="button" onClick={() => playTrack(t.id)} className="flex min-w-0 grow items-center gap-3 p-2 text-left active:scale-[0.98]">
                    <Cover url={t.cover_url} size="h-14 w-14" />
                    <span className="min-w-0 grow">
                      <span className={"block truncate font-semibold " + (t.id === current ? "text-[#F0D77A]" : "text-white")}>{t.title}</span>
                      <span className="block truncate text-xs text-white/60">{t.artist ?? t.church ?? "CEN MUSIC"}</span>
                    </span>
                    <span className="text-white/70"><Icon name={t.id === current && playing ? "pause" : "play"} size={18} /></span>
                  </button>
                  <Link href={`/music/${t.id}`} aria-label={"Page et partage : " + t.title} className={round(false)}><Icon name="share" size={18} /></Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <audio ref={audio} preload="none"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onError={() => { setErr(true); setPlaying(false); }} onEnded={ended} />

      {track && (
        <div className="fixed inset-x-2 mx-auto max-w-xl rounded-2xl bg-[#1e0b45]/95 p-3 text-white shadow-2xl backdrop-blur"
          style={{ bottom: "calc(env(safe-area-inset-bottom) + 70px)", zIndex: 860 }}>
          <div className="flex items-center gap-2">
            <Cover url={track.cover_url} size="h-12 w-12" />
            <div className="min-w-0 grow">
              <p className="truncate text-sm font-semibold">{track.title}</p>
              <p className="truncate text-xs text-white/60">{err ? "Audio indisponible" : track.artist ?? "CEN MUSIC"}</p>
            </div>
            <button type="button" onClick={() => partager(track)} aria-label="Partager sur WhatsApp" className={round(false)}><Icon name="share" size={18} /></button>
            <button type="button" onClick={prev} aria-label="Précédent" className={round(false)}><Icon name="prev" /></button>
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Lecture"} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#1e0b45]"><Icon name={playing ? "pause" : "play"} /></button>
            <button type="button" onClick={() => move(1)} aria-label="Suivant" className={round(false)}><Icon name="next" /></button>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs tabular-nums text-white/60">
            <span>{fmt(time)}</span>
            <input type="range" min={0} max={dur || 0} step={1} value={Math.min(time, dur || 0)} aria-label="Progression"
              onChange={(e) => { if (audio.current) audio.current.currentTime = Number(e.target.value); }}
              className="h-1 min-w-0 grow accent-[#F0D77A]" />
            <span>{fmt(dur)}</span>
            <input type="range" min={0} max={1} step={0.05} value={volume} aria-label="Volume"
              onChange={(e) => setVolume(Number(e.target.value))} className="h-1 w-16 accent-[#F0D77A]" />
          </div>
        </div>
      )}
    </div>
  );
}
