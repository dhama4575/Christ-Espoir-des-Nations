"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Church = { id: string; slug: string; name: string };
type Tab = "actus" | "events" | "photos" | "videos";
type Actu = { id: string; title: string; published_at: string | null };
type Ev = { id: string; title: string; category: string; starts_at: string };
type Media = { id: string; kind: string; title: string | null; storage_path: string | null; youtube_id: string | null };

const CATS: Record<string, string> = {
  evenement: "Événement", culte: "Culte", priere: "Programme de prière",
  chorale: "Chorale", femmes: "Activités des femmes", jeunes: "Activités des jeunes",
};
const TABS: { key: Tab; label: string }[] = [
  { key: "actus", label: "Actualités" },
  { key: "events", label: "Programmes" },
  { key: "photos", label: "Photos" },
  { key: "videos", label: "Vidéos" },
];

function mediaUrl(path: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return path && base ? `${base}/storage/v1/object/public/media/${path}` : null;
}
function ytId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}
async function shrink(file: File, max: number): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/jpeg", 0.82));
}

export default function Page() {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [churches, setChurches] = useState<Church[]>([]);
  const [churchId, setChurchId] = useState("");
  const [tab, setTab] = useState<Tab>("actus");
  const [actus, setActus] = useState<Actu[]>([]);
  const [events, setEvents] = useState<Ev[]>([]);
  const [media, setMedia] = useState<Media[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("evenement");
  const [startsAt, setStartsAt] = useState("");
  const [place, setPlace] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [link, setLink] = useState("");

  const church = churches.find((c) => c.id === churchId);

  const loadAll = useCallback(async (id: string) => {
    const sb = supabaseBrowser();
    const [a, e, m] = await Promise.all([
      sb.from("announcements").select("id,title,published_at").eq("church_id", id).order("published_at", { ascending: false }).limit(30),
      sb.from("events").select("id,title,category,starts_at").eq("church_id", id).order("starts_at", { ascending: false }).limit(30),
      sb.from("church_media").select("id,kind,title,storage_path,youtube_id").eq("church_id", id).order("created_at", { ascending: false }).limit(60),
    ]);
    setActus((a.data ?? []) as Actu[]);
    setEvents((e.data ?? []) as Ev[]);
    setMedia((m.data ?? []) as Media[]);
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
        const national = rs.some((r) => r.role === "super_admin" || r.role === "international");
        const ids = rs.filter((r) => (r.role === "church_admin" || r.role === "pastor") && r.church_id).map((r) => r.church_id as string);
        const { data: cs } = await sb.from("churches").select("id,slug,name").order("name");
        const list = ((cs ?? []) as Church[]).filter((c) => national || ids.includes(c.id));
        setChurches(list);
        if (list[0]) { setChurchId(list[0].id); await loadAll(list[0].id); }
      } finally {
        setReady(true);
      }
    })();
  }, [loadAll]);

  function reset() { setTitle(""); setBody(""); setStartsAt(""); setPlace(""); setFile(null); setLink(""); }

  async function pickChurch(id: string) { setChurchId(id); setMsg(null); await loadAll(id); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!church || !userId) return;
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    let error: { message: string } | null = null;
    try {
      if (tab === "actus") {
        const r = await sb.from("announcements").insert({
          church_id: church.id, title: title.trim(), body: body.trim() || null,
          visibility: "public", author_id: userId, published_at: new Date().toISOString(),
        });
        error = r.error;
      } else if (tab === "events") {
        const r = await sb.from("events").insert({
          church_id: church.id, title: title.trim(), category, description: body.trim() || null,
          starts_at: new Date(startsAt).toISOString(), location: place.trim() || null, created_by: userId,
        });
        error = r.error;
      } else if (tab === "photos") {
        if (!file) throw new Error("Choisissez une photo.");
        const blob = await shrink(file, 1600);
        const path = `${church.slug}/galerie/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const up = await sb.storage.from("media").upload(path, blob, { contentType: "image/jpeg" });
        if (up.error) throw up.error;
        const r = await sb.from("church_media").insert({
          church_id: church.id, kind: "photo", title: title.trim() || null, storage_path: path, created_by: userId,
        });
        error = r.error;
      } else {
        const id = ytId(link);
        if (!id) throw new Error("Ce lien YouTube n'est pas reconnu.");
        const r = await sb.from("church_media").insert({
          church_id: church.id, kind: "video", title: title.trim() || null, youtube_id: id, created_by: userId,
        });
        error = r.error;
      }
    } catch (err) {
      error = { message: err instanceof Error ? err.message : "Erreur" };
    }
    setBusy(false);
    if (error) return setMsg("Publication impossible : " + error.message);
    reset();
    setMsg("Publié.");
    await loadAll(church.id);
  }

  async function remove(kind: "announcements" | "events" | "church_media", id: string, path?: string | null) {
    if (!window.confirm("Supprimer cet élément ?")) return;
    const sb = supabaseBrowser();
    const { error } = await sb.from(kind).delete().eq("id", id);
    if (error) return setMsg("Suppression impossible.");
    if (path) await sb.storage.from("media").remove([path]);
    if (church) await loadAll(church.id);
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";
  const photos = media.filter((m) => m.kind === "photo");
  const videos = media.filter((m) => m.kind === "video");

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Publier du contenu</h1>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !userId && (
        <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>
      )}
      {ready && userId && churches.length === 0 && <p className="placeholder-note">Aucune église n'est rattachée à votre compte.</p>}

      {ready && userId && churches.length > 0 && (
        <div className="space-y-8">
          <div className="card space-y-4">
            <label className="block"><span className="text-sm text-ivory/80">Église</span>
              <select value={churchId} onChange={(e) => void pickChurch(e.target.value)} className={field}>
                {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
            <div className="flex flex-wrap gap-2">
              {TABS.map((t) => (
                <button key={t.key} type="button" onClick={() => { setTab(t.key); setMsg(null); reset(); }}
                  className={tab === t.key ? "btn-gold px-4 py-2 text-xs" : "btn-outline px-4 py-2 text-xs"}>{t.label}</button>
              ))}
            </div>
          </div>

          <form onSubmit={submit} className="card space-y-5">
            <h2 className="text-2xl text-gold-light">
              {tab === "actus" && "Nouvelle actualité"}{tab === "events" && "Nouveau programme ou événement"}
              {tab === "photos" && "Nouvelle photo"}{tab === "videos" && "Nouvelle vidéo YouTube"}
            </h2>
            <label className="block"><span className="text-sm text-ivory/80">Titre{tab === "photos" || tab === "videos" ? " (facultatif)" : ""}</span>
              <input required={tab === "actus" || tab === "events"} value={title} onChange={(e) => setTitle(e.target.value)} className={field} /></label>
            {(tab === "actus" || tab === "events") && (
              <label className="block"><span className="text-sm text-ivory/80">Texte</span>
                <textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} className={field} /></label>
            )}
            {tab === "events" && (
              <>
                <label className="block"><span className="text-sm text-ivory/80">Type</span>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
                    {Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select></label>
                <label className="block"><span className="text-sm text-ivory/80">Date et heure</span>
                  <input type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={field} /></label>
                <label className="block"><span className="text-sm text-ivory/80">Lieu (facultatif)</span>
                  <input value={place} onChange={(e) => setPlace(e.target.value)} className={field} /></label>
              </>
            )}
            {tab === "photos" && (
              <label className="block"><span className="text-sm text-ivory/80">Photo</span>
                <input type="file" accept="image/*" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm" /></label>
            )}
            {tab === "videos" && (
              <label className="block"><span className="text-sm text-ivory/80">Lien YouTube</span>
                <input required value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className={field} /></label>
            )}
            {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
            <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Publication..." : "Publier"}</button>
          </form>

          <div className="space-y-3">
            <h2 className="text-2xl text-gold-light">Déjà publié</h2>
            {tab === "actus" && (actus.length === 0 ? <p className="placeholder-note">Aucune actualité.</p> : actus.map((a) => (
              <div key={a.id} className="card flex items-center justify-between gap-4">
                <p>{a.title}</p>
                <button onClick={() => remove("announcements", a.id)} className="btn-outline shrink-0 px-4 py-2 text-xs">Supprimer</button>
              </div>)))}
            {tab === "events" && (events.length === 0 ? <p className="placeholder-note">Aucun programme.</p> : events.map((x) => (
              <div key={x.id} className="card flex items-center justify-between gap-4">
                <div><p>{x.title}</p><p className="text-xs text-ivory/60">{CATS[x.category] ?? x.category} · {new Date(x.starts_at).toLocaleString("fr-FR")}</p></div>
                <button onClick={() => remove("events", x.id)} className="btn-outline shrink-0 px-4 py-2 text-xs">Supprimer</button>
              </div>)))}
            {tab === "photos" && (photos.length === 0 ? <p className="placeholder-note">Aucune photo.</p> : (
              <div className="grid grid-cols-2 gap-3">
                {photos.map((p) => (
                  <div key={p.id} className="card p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={mediaUrl(p.storage_path) ?? ""} alt={p.title ?? ""} className="h-32 w-full rounded-lg object-cover" />
                    <button onClick={() => remove("church_media", p.id, p.storage_path)} className="btn-outline mt-3 w-full px-3 py-2 text-xs">Supprimer</button>
                  </div>))}
              </div>))}
            {tab === "videos" && (videos.length === 0 ? <p className="placeholder-note">Aucune vidéo.</p> : videos.map((v) => (
              <div key={v.id} className="card flex items-center justify-between gap-4">
                <p>{v.title || v.youtube_id}</p>
                <button onClick={() => remove("church_media", v.id)} className="btn-outline shrink-0 px-4 py-2 text-xs">Supprimer</button>
              </div>)))}
          </div>
          {church && <Link href={`/eglises/${church.slug}`} className="btn-outline">Voir la page publique</Link>}
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
