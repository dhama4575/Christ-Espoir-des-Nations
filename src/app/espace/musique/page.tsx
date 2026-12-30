"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Church = { id: string; slug: string; name: string };
type Track = {
  id: string; title: string; artist: string | null; category: string; is_published: boolean;
  rights_confirmed: boolean; audio_path: string; cover_path: string | null; church_id: string | null;
};
type Album = { id: string; title: string; artist: string | null; cover_path: string | null };
type Playlist = { id: string; title: string };
type Tab = "tracks" | "albums" | "playlists";

const CATS: Record<string, string> = {
  louange: "Louange", adoration: "Adoration", musique_chretienne: "Musiques chrétiennes",
  chorale: "Chorales", production: "Productions du ministère",
};

const TYPES: Record<string, string> = {
  mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", mp4: "audio/mp4",
  aac: "audio/aac", ogg: "audio/ogg", flac: "audio/flac",
};

async function shrink(file: File, max: number): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/jpeg", 0.85));
}
function rid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function Page() {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [national, setNational] = useState(false);
  const [churches, setChurches] = useState<Church[]>([]);
  const [tab, setTab] = useState<Tab>("tracks");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // formulaire morceau
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [albumId, setAlbumId] = useState("");
  const [category, setCategory] = useState("louange");
  const [churchId, setChurchId] = useState("");
  const [audio, setAudio] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [rights, setRights] = useState(false);
  const [holder, setHolder] = useState("");
  const [notes, setNotes] = useState("");
  // album
  const [alTitle, setAlTitle] = useState("");
  const [alArtist, setAlArtist] = useState("");
  const [alCover, setAlCover] = useState<File | null>(null);
  // playlist
  const [plTitle, setPlTitle] = useState("");
  const [plDesc, setPlDesc] = useState("");
  const [plPick, setPlPick] = useState<string[]>([]);

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const [t, a, p] = await Promise.all([
      sb.from("tracks").select("id,title,artist,category,is_published,rights_confirmed,audio_path,cover_path,church_id").order("created_at", { ascending: false }).limit(100),
      sb.from("albums").select("id,title,artist,cover_path").order("title"),
      sb.from("playlists").select("id,title").order("title"),
    ]);
    setTracks((t.data ?? []) as Track[]);
    setAlbums((a.data ?? []) as Album[]);
    setPlaylists((p.data ?? []) as Playlist[]);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        setUserId(data.user.id);
        const { data: roles } = await sb.from("user_roles").select("role,church_id");
        const rs = (roles ?? []) as { role: string; church_id: string | null }[];
        const nat = rs.some((r) => r.role === "super_admin" || r.role === "international");
        setNational(nat);
        const ids = rs.filter((r) => (r.role === "church_admin" || r.role === "pastor") && r.church_id).map((r) => r.church_id as string);
        const { data: cs } = await sb.from("churches").select("id,slug,name").order("name");
        const list = ((cs ?? []) as Church[]).filter((c) => nat || ids.includes(c.id));
        setChurches(list);
        setChurchId(nat ? "" : list[0]?.id ?? "");
        if (nat || list.length > 0) await load();
      } finally {
        setReady(true);
      }
    })();
  }, [load]);

  async function addTrack(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !audio) return;
    setBusy(true);
    setMsg("Envoi en cours. Gardez la page ouverte.");
    const sb = supabaseBrowser();
    try {
      if (audio.size > 40 * 1024 * 1024) throw new Error("Le fichier audio dépasse 40 Mo.");
      if (rights && !holder.trim()) throw new Error("Indiquez le titulaire des droits ou la source de l'autorisation.");
      const church = churches.find((c) => c.id === churchId);
      if (!national && !church) throw new Error("Choisissez votre église.");
      const folder = church ? church.slug : "music";
      const ext = (audio.name.trim().split(".").pop() ?? "").toLowerCase();
      const type = TYPES[ext];
      if (!type) throw new Error("Choisissez un fichier audio (MP3 ou WAV).");

      let content: ArrayBuffer;
      try {
        content = await audio.arrayBuffer();
      } catch {
        throw new Error("Le téléphone ne peut pas lire ce fichier. Téléchargez-le d'abord.");
      }
      if (content.byteLength === 0) throw new Error("Ce fichier est vide. Téléchargez-le d'abord.");

      let audioPath = "";
      let problem = "";
      for (let i = 1; i <= 3; i++) {
        const target = `${folder}/musique/${rid()}.${ext}`;
        const up = await sb.storage.from("media").upload(target, content, { contentType: type });
        if (!up.error) {
          audioPath = target;
          break;
        }
        problem = up.error.message;
      }
      if (!audioPath) throw new Error(problem + ". Essayez en Wi-Fi.");

      let coverPath: string | null = null;
      if (cover) {
        coverPath = `${folder}/musique/${rid()}.jpg`;
        const upc = await sb.storage.from("media").upload(coverPath, await shrink(cover, 800), { contentType: "image/jpeg" });
        if (upc.error) throw upc.error;
      }
      const { error } = await sb.from("tracks").insert({
        title: title.trim(), artist: artist.trim() || null, album_id: albumId || null, category,
        church_id: church ? church.id : null, audio_path: audioPath, cover_path: coverPath,
        rights_confirmed: rights, is_published: rights, rights_holder: rights ? holder.trim() : null,
        rights_notes: notes.trim() || null, created_by: userId,
      });
      if (error) throw error;
      setTitle(""); setArtist(""); setAudio(null); setCover(null); setRights(false); setHolder(""); setNotes("");
      setMsg(rights ? "Morceau publié sur CEN MUSIC." : "Morceau enregistré en brouillon. Il ne sera visible qu'après confirmation des droits.");
      await load();
    } catch (err) {
      setMsg("Enregistrement impossible : " + (err instanceof Error ? err.message : "erreur"));
    }
    setBusy(false);
  }

  async function publishTrack(t: Track) {
    let holderName = "";
    if (!t.rights_confirmed) {
      holderName = (window.prompt("Titulaire des droits ou source de l'autorisation (obligatoire) :") ?? "").trim();
      if (!holderName) return setMsg("Publication annulée : il faut indiquer le titulaire des droits.");
    }
    const patch = t.rights_confirmed
      ? { is_published: true }
      : { is_published: true, rights_confirmed: true, rights_holder: holderName };
    const { error } = await supabaseBrowser().from("tracks").update(patch).eq("id", t.id);
    if (error) return setMsg("Modification impossible.");
    await load();
  }
  async function unpublishTrack(t: Track) {
    const { error } = await supabaseBrowser().from("tracks").update({ is_published: false }).eq("id", t.id);
    if (error) return setMsg("Modification impossible.");
    await load();
  }
  async function removeTrack(t: Track) {
    if (!window.confirm("Supprimer ce morceau ?")) return;
    const sb = supabaseBrowser();
    const { error } = await sb.from("tracks").delete().eq("id", t.id);
    if (error) return setMsg("Suppression impossible.");
    await sb.storage.from("media").remove([t.audio_path, ...(t.cover_path ? [t.cover_path] : [])]);
    await load();
  }

  async function addAlbum(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    try {
      let coverPath: string | null = null;
      if (alCover) {
        coverPath = `music/albums/${rid()}.jpg`;
        const up = await sb.storage.from("media").upload(coverPath, await shrink(alCover, 800), { contentType: "image/jpeg" });
        if (up.error) throw up.error;
      }
      const { error } = await sb.from("albums").insert({ title: alTitle.trim(), artist: alArtist.trim() || null, cover_path: coverPath });
      if (error) throw error;
      setAlTitle(""); setAlArtist(""); setAlCover(null);
      setMsg("Album créé.");
      await load();
    } catch (err) {
      setMsg("Création impossible : " + (err instanceof Error ? err.message : "erreur"));
    }
    setBusy(false);
  }
  async function removeAlbum(a: Album) {
    if (!window.confirm("Supprimer cet album ? Les morceaux restent, sans album.")) return;
    const sb = supabaseBrowser();
    const { error } = await sb.from("albums").delete().eq("id", a.id);
    if (error) return setMsg("Suppression impossible.");
    if (a.cover_path) await sb.storage.from("media").remove([a.cover_path]);
    await load();
  }

  async function addPlaylist(e: React.FormEvent) {
    e.preventDefault();
    if (plPick.length === 0) return setMsg("Choisissez au moins un morceau.");
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    try {
      const { data, error } = await sb.from("playlists").insert({ title: plTitle.trim(), description: plDesc.trim() || null, is_published: true }).select("id").single();
      if (error || !data) throw error ?? new Error("playlist");
      const rows = plPick.map((id, i) => ({ playlist_id: (data as { id: string }).id, track_id: id, position: i }));
      const { error: e2 } = await sb.from("playlist_tracks").insert(rows);
      if (e2) throw e2;
      setPlTitle(""); setPlDesc(""); setPlPick([]);
      setMsg("Playlist créée.");
      await load();
    } catch (err) {
      setMsg("Création impossible : " + (err instanceof Error ? err.message : "erreur"));
    }
    setBusy(false);
  }
  async function removePlaylist(p: Playlist) {
    if (!window.confirm("Supprimer cette playlist ?")) return;
    const { error } = await supabaseBrowser().from("playlists").delete().eq("id", p.id);
    if (error) return setMsg("Suppression impossible.");
    await load();
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";
  const published = tracks.filter((t) => t.is_published);
  const tabs: { key: Tab; label: string }[] = [{ key: "tracks", label: "Morceaux" }, ...(national ? [{ key: "albums" as Tab, label: "Albums" }, { key: "playlists" as Tab, label: "Playlists" }] : [])];

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Gérer CEN MUSIC</h1>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !userId && <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>}
      {ready && userId && !national && churches.length === 0 && <p className="placeholder-note">Aucune église n'est rattachée à votre compte.</p>}

      {ready && userId && (national || churches.length > 0) && (
        <div className="space-y-8">
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button key={t.key} type="button" onClick={() => { setTab(t.key); setMsg(null); }}
                className={(tab === t.key ? "btn-gold" : "btn-outline") + " px-4 py-2 text-xs"}>{t.label}</button>
            ))}
          </div>
          {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}

          {tab === "tracks" && (
            <>
              <form onSubmit={addTrack} className="card space-y-5">
                <h2 className="text-2xl text-gold-light">Ajouter un morceau (corrigé)</h2>
                <label className="block"><span className="text-sm text-ivory/80">Titre</span>
                  <input required value={title} onChange={(e) => setTitle(e.target.value)} className={field} /></label>
                <label className="block"><span className="text-sm text-ivory/80">Artiste ou chorale</span>
                  <input value={artist} onChange={(e) => setArtist(e.target.value)} className={field} /></label>
                <label className="block"><span className="text-sm text-ivory/80">Catégorie</span>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
                    {Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select></label>
                <label className="block"><span className="text-sm text-ivory/80">Album (facultatif)</span>
                  <select value={albumId} onChange={(e) => setAlbumId(e.target.value)} className={field}>
                    <option value="">Aucun album</option>
                    {albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
                  </select></label>
                <label className="block"><span className="text-sm text-ivory/80">Église{national ? " (facultatif : laissez vide pour le ministère)" : ""}</span>
                  <select value={churchId} onChange={(e) => setChurchId(e.target.value)} className={field}>
                    {national && <option value="">Le ministère (national)</option>}
                    {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select></label>
                <label className="block"><span className="text-sm text-ivory/80">Fichier audio (40 Mo maximum)</span>
                  <input type="file" required onChange={(e) => setAudio(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm" /></label>
                <label className="block"><span className="text-sm text-ivory/80">Pochette (image, facultatif)</span>
                  <input type="file" accept="image/*" onChange={(e) => setCover(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm" /></label>
                <div className="rounded-xl border border-gold/40 bg-ink-soft p-4 space-y-3">
                  <p className="text-sm font-semibold text-gold-light">Droits de diffusion</p>
                  <label className="flex items-start gap-3 text-sm">
                    <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} className="mt-1 h-4 w-4" />
                    <span>Je confirme que le ministère détient les droits de diffusion de ce morceau, ou en a l'autorisation écrite du titulaire.</span>
                  </label>
                  {rights && (
                    <label className="block"><span className="text-sm text-ivory/80">Titulaire des droits ou source de l'autorisation</span>
                      <input value={holder} onChange={(e) => setHolder(e.target.value)} className={field} /></label>
                  )}
                  <label className="block"><span className="text-sm text-ivory/80">Notes sur les droits (facultatif)</span>
                    <input value={notes} onChange={(e) => setNotes(e.target.value)} className={field} /></label>
                  <p className="text-xs text-ivory/60">Sans cette confirmation, le morceau reste en brouillon et n'est pas visible.</p>
                </div>
                <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Envoi en cours..." : "Enregistrer le morceau"}</button>
                {msg && <p className="text-sm font-semibold">{msg}</p>}
              </form>

              <div className="space-y-3">
                <h2 className="text-2xl text-gold-light">Vos morceaux</h2>
                {tracks.length === 0 && <p className="placeholder-note">Aucun morceau.</p>}
                {tracks.map((t) => (
                  <div key={t.id} className="card space-y-3">
                    <div>
                      <p className="text-lg">{t.title}</p>
                      <p className="text-xs text-ivory/60">{t.artist ?? ""} · {CATS[t.category] ?? t.category}</p>
                      <p className={"mt-1 text-sm font-semibold " + (t.is_published ? "text-gold-dark" : "text-ivory/60")}>
                        {t.is_published ? "● Publié" : t.rights_confirmed ? "Retiré du site" : "Brouillon : droits non confirmés"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {t.is_published
                        ? <button onClick={() => unpublishTrack(t)} className="btn-outline px-4 py-2 text-xs">Retirer du site</button>
                        : <button onClick={() => publishTrack(t)} className="btn-gold px-4 py-2 text-xs">{t.rights_confirmed ? "Publier" : "Confirmer les droits et publier"}</button>}
                      <button onClick={() => removeTrack(t)} className="btn-outline px-4 py-2 text-xs">Supprimer</button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === "albums" && national && (
            <>
              <form onSubmit={addAlbum} className="card space-y-5">
                <h2 className="text-2xl text-gold-light">Créer un album</h2>
                <label className="block"><span className="text-sm text-ivory/80">Titre de l'album</span>
                  <input required value={alTitle} onChange={(e) => setAlTitle(e.target.value)} className={field} /></label>
                <label className="block"><span className="text-sm text-ivory/80">Artiste ou chorale</span>
                  <input value={alArtist} onChange={(e) => setAlArtist(e.target.value)} className={field} /></label>
                <label className="block"><span className="text-sm text-ivory/80">Pochette (image)</span>
                  <input type="file" accept="image/*" onChange={(e) => setAlCover(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm" /></label>
                <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">Créer l'album</button>
              </form>
              <div className="space-y-3">
                {albums.length === 0 && <p className="placeholder-note">Aucun album.</p>}
                {albums.map((a) => (
                  <div key={a.id} className="card flex items-center justify-between gap-4">
                    <div><p className="text-lg">{a.title}</p><p className="text-xs text-ivory/60">{a.artist ?? ""}</p></div>
                    <button onClick={() => removeAlbum(a)} className="btn-outline shrink-0 px-4 py-2 text-xs">Supprimer</button>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === "playlists" && national && (
            <>
              <form onSubmit={addPlaylist} className="card space-y-5">
                <h2 className="text-2xl text-gold-light">Créer une playlist</h2>
                <label className="block"><span className="text-sm text-ivory/80">Titre</span>
                  <input required value={plTitle} onChange={(e) => setPlTitle(e.target.value)} className={field} /></label>
                <label className="block"><span className="text-sm text-ivory/80">Description (facultatif)</span>
                  <input value={plDesc} onChange={(e) => setPlDesc(e.target.value)} className={field} /></label>
                <div>
                  <p className="text-sm text-ivory/80">Morceaux publiés à inclure</p>
                  {published.length === 0 && <p className="placeholder-note mt-2">Aucun morceau publié pour le moment.</p>}
                  <div className="mt-2 space-y-2">
                    {published.map((t) => (
                      <label key={t.id} className="flex items-center gap-3 text-sm">
                        <input type="checkbox" checked={plPick.includes(t.id)} className="h-4 w-4"
                          onChange={(e) => setPlPick((p) => (e.target.checked ? [...p, t.id] : p.filter((x) => x !== t.id)))} />
                        {t.title}{t.artist ? " · " + t.artist : ""}
                      </label>
                    ))}
                  </div>
                </div>
                <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">Créer la playlist</button>
              </form>
              <div className="space-y-3">
                {playlists.length === 0 && <p className="placeholder-note">Aucune playlist.</p>}
                {playlists.map((p) => (
                  <div key={p.id} className="card flex items-center justify-between gap-4">
                    <p className="text-lg">{p.title}</p>
                    <button onClick={() => removePlaylist(p)} className="btn-outline shrink-0 px-4 py-2 text-xs">Supprimer</button>
                  </div>
                ))}
              </div>
            </>
          )}
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
