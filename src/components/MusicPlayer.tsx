"use client";

import { useState } from "react";
import Link from "next/link";
import { usePlayer, playQueue } from "@/lib/player";

export type Track = {
  id: string; title: string; artist: string | null; audio_url: string; cover_url: string | null;
  album: string | null; album_id: string | null; category: string; church: string | null;
};
export type Album = { id: string; title: string; artist: string | null; cover_url: string | null };
export type Playlist = { id: string; title: string; description: string | null; track_ids: string[] };

const CATS = [
  { key: "all", label: "Tout" }, { key: "louange", label: "Louange" }, { key: "adoration", label: "Adoration" },
  { key: "musique_chretienne", label: "Musiques chrétiennes" }, { key: "chorale", label: "Chorales" }, { key: "production", label: "Productions CEN" },
];
const VIEWS = [
  { key: "nouveautes", label: "Dernières sorties" }, { key: "titres", label: "Tous les titres" },
  { key: "albums", label: "Albums" }, { key: "singles", label: "Singles" }, { key: "artistes", label: "Artistes" },
];

function Cover({ url, size }: { url: string | null; size: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" loading="lazy" className={size + " shrink-0 rounded-xl object-cover"} />
  ) : (
    <span className={size + " flex shrink-0 items-center justify-center rounded-xl bg-[#5B21B6] text-xs font-bold text-[#F0D77A]"}>CEN</span>
  );
}

export default function MusicPlayer({ tracks, albums, playlists }: { tracks: Track[]; albums: Album[]; playlists: Playlist[] }) {
  const p = usePlayer();
  const current = p.queue[p.index]?.id;
  const [view, setView] = useState("titres");
  const [cat, setCat] = useState("all");
  const [album, setAlbum] = useState("");
  const [artist, setArtist] = useState("");
  const [playlist, setPlaylist] = useState("");
  const [q, setQ] = useState("");

  const artists = Array.from(new Set(tracks.map((t) => t.artist ?? ""))).filter(Boolean).sort();
  const search = q.trim().toLowerCase();

  let list = tracks;
  if (playlist) {
    const ids = playlists.find((x) => x.id === playlist)?.track_ids ?? [];
    list = ids.map((id) => tracks.find((t) => t.id === id)).filter((t): t is Track => Boolean(t));
  }
  if (album) list = list.filter((t) => t.album_id === album).reverse();
  if (artist) list = list.filter((t) => t.artist === artist);
  if (cat !== "all") list = list.filter((t) => t.category === cat);
  if (search) list = list.filter((t) => [t.title, t.artist, t.album].some((v) => (v ?? "").toLowerCase().includes(search)));
  else if (view === "singles") list = list.filter((t) => !t.album_id);
  else if (view === "nouveautes") list = list.slice(0, 10);

  const grid = !search && ((view === "albums" && !album) || (view === "artistes" && !artist));
  const title = albums.find((a) => a.id === album)?.title ?? artist;

  function open(v: string) {
    setView(v);
    setAlbum("");
    setArtist("");
    setPlaylist("");
    setQ("");
  }

  const chip = (on: boolean) => "shrink-0 rounded-full px-4 py-2 text-xs font-semibold " + (on ? "bg-[#F0D77A] text-[#1e0b45]" : "bg-white/10 text-white");

  return (
    <div data-lecteur className="rounded-3xl bg-gradient-to-b from-[#3b0f8c] via-[#1e0b45] to-[#0f0a1f] p-4 text-white shadow-2xl">
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chanson ou artiste" aria-label="Rechercher" className="mb-3 w-full rounded-full bg-white/10 px-5 py-3 text-base text-white outline-none" />

      <div className="flex gap-5 overflow-x-auto border-b border-white/10">
        {VIEWS.map((v) => (
          <button key={v.key} type="button" onClick={() => open(v.key)} className={"shrink-0 border-b-2 pb-3 text-sm font-bold " + (view === v.key ? "border-[#F0D77A] text-white" : "border-transparent text-white/50")}>{v.label}</button>
        ))}
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {CATS.map((c) => <button key={c.key} type="button" onClick={() => setCat(c.key)} className={chip(cat === c.key)}>{c.label}</button>)}
      </div>

      {playlists.length > 0 && view === "titres" && (
        <select value={playlist} onChange={(e) => setPlaylist(e.target.value)} aria-label="Playlist" className="mt-2 w-full rounded-full bg-white/10 px-4 py-3 text-sm text-white">
          <option className="text-black" value="">Toutes les playlists</option>
          {playlists.map((x) => <option className="text-black" key={x.id} value={x.id}>{x.title}</option>)}
        </select>
      )}

      {grid ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {view === "albums" && albums.map((a) => (
            <button key={a.id} type="button" onClick={() => setAlbum(a.id)} className="text-left">
              <Cover url={a.cover_url} size="aspect-square w-full" />
              <span className="mt-2 block truncate text-sm font-bold">{a.title}</span>
              <span className="block truncate text-xs text-white/60">{a.artist ?? "CEN MUSIC"}</span>
            </button>
          ))}
          {view === "artistes" && artists.map((n) => (
            <button key={n} type="button" onClick={() => setArtist(n)}>
              <Cover url={tracks.find((t) => t.artist === n && t.cover_url)?.cover_url ?? null} size="aspect-square w-full !rounded-full" />
              <span className="mt-2 block truncate text-sm font-bold">{n}</span>
            </button>
          ))}
          {(view === "albums" ? albums.length : artists.length) === 0 && <p className="col-span-full py-8 text-center text-sm text-white/60">Rien à afficher pour le moment.</p>}
        </div>
      ) : (
        <>
          {title && <button type="button" onClick={() => { setAlbum(""); setArtist(""); }} className="mt-4 text-sm font-bold text-[#F0D77A]">‹ {title}</button>}
          <div className="mt-4 flex items-center justify-between">
            <span className="text-sm text-white/60">{list.length} titre{list.length > 1 ? "s" : ""}</span>
            {list.length > 0 && (
              <button type="button" onClick={() => playQueue(list, list[0].id)} className="rounded-full bg-[#F0D77A] px-5 py-3 text-sm font-bold text-[#1e0b45]">{album ? "Écouter l’album" : "Tout écouter"}</button>
            )}
          </div>
          {list.length === 0 && <p className="py-8 text-center text-sm text-white/60">Aucun morceau pour le moment.</p>}
          <ul className="mt-3">
            {list.map((t) => (
              <li key={t.id} className={"flex items-center rounded-2xl " + (t.id === current ? "bg-white/10" : "")}>
                <button type="button" onClick={() => playQueue(list, t.id)} className="flex min-w-0 grow items-center gap-3 p-2 text-left active:scale-[0.98]">
                  <Cover url={t.cover_url} size="h-14 w-14" />
                  <span className="min-w-0 grow">
                                        <span className={"block truncate font-semibold " + (t.id === current ? "text-[#F0D77A]" : "text-white")}>{t.title}</span>
                    <span className="block truncate text-xs text-white/60">{t.artist ?? t.church ?? "CEN MUSIC"}</span>
                  </span>
                  <span className="text-xs text-white/60">{t.id === current && p.playing ? "En cours" : ""}</span>
                </button>
                <Link href={`/music/${t.id}`} aria-label={"Détails et partage : " + t.title} className="px-3 py-3 text-lg text-white/70">⋯</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

