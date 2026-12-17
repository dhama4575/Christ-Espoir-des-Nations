"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Church = { id: string; slug: string; name: string };
type Sermon = { id: string; title: string; category: string; preacher: string | null; preached_on: string | null };

const CATS = ["Prédication", "Enseignement biblique", "Conférence", "Témoignage", "Séminaire", "Culte enregistré"];

function ytId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export default function Page() {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [national, setNational] = useState(false);
  const [churches, setChurches] = useState<Church[]>([]);
  const [target, setTarget] = useState("");
  const [items, setItems] = useState<Sermon[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [title, setTitle] = useState("");
  const [preacher, setPreacher] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState(CATS[0]);
  const [description, setDescription] = useState("");
  const [link, setLink] = useState("");
  const [audio, setAudio] = useState<File | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser()
      .from("sermons")
      .select("id,title,category,preacher,preached_on")
      .order("preached_on", { ascending: false, nullsFirst: false })
      .limit(50);
    setItems((data ?? []) as Sermon[]);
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
        setTarget(nat ? "national" : list[0]?.id ?? "");
        await load();
      } finally {
        setReady(true);
      }
    })();
  }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    try {
      let yt: string | null = null;
      if (link.trim()) {
        yt = ytId(link);
        if (!yt) throw new Error("Ce lien YouTube n'est pas reconnu.");
      }
      const church = churches.find((c) => c.id === target);
      const folder = target === "national" ? "national" : church?.slug;
      if (!folder) throw new Error("Choisissez une église.");
      let audioPath: string | null = null;
      if (audio) {
        if (audio.size > 40 * 1024 * 1024) throw new Error("Le fichier audio dépasse 40 Mo.");
        const ext = (audio.name.split(".").pop() ?? "mp3").toLowerCase().replace(/[^a-z0-9]/g, "");
        audioPath = `${folder}/audio/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || "mp3"}`;
        const up = await sb.storage.from("media").upload(audioPath, audio, { contentType: audio.type || "audio/mpeg" });
        if (up.error) throw up.error;
      }
      if (!yt && !audioPath) throw new Error("Ajoutez un lien YouTube ou un fichier audio.");
      const { error } = await sb.from("sermons").insert({
        church_id: target === "national" ? null : target, category, title: title.trim(),
        description: description.trim() || null, preacher: preacher.trim() || null,
        preached_on: date || null, youtube_video_id: yt, audio_path: audioPath,
        visibility: "public", created_by: userId,
      });
      if (error) throw error;
      setTitle(""); setPreacher(""); setDate(""); setDescription(""); setLink(""); setAudio(null);
      setMsg("Publié dans la bibliothèque.");
      await load();
    } catch (err) {
      setMsg("Publication impossible : " + (err instanceof Error ? err.message : "erreur"));
    }
    setBusy(false);
  }

  async function remove(id: string) {
    if (!window.confirm("Supprimer cette prédication ?")) return;
    const { error } = await supabaseBrowser().from("sermons").delete().eq("id", id);
    if (error) return setMsg("Suppression impossible.");
    await load();
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Publier une prédication</h1>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !userId && <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>}
      {ready && userId && !national && churches.length === 0 && <p className="placeholder-note">Aucune église n'est rattachée à votre compte.</p>}

      {ready && userId && (national || churches.length > 0) && (
        <div className="space-y-10">
          <form onSubmit={create} className="card space-y-5">
            <label className="block"><span className="text-sm text-ivory/80">Publier pour</span>
              <select value={target} onChange={(e) => setTarget(e.target.value)} className={field}>
                {national && <option value="national">Le ministère (national)</option>}
                {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
            <label className="block"><span className="text-sm text-ivory/80">Titre</span>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Nom du prédicateur</span>
              <input value={preacher} onChange={(e) => setPreacher(e.target.value)} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Date de la prédication</span>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Catégorie</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
                {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select></label>
            <label className="block"><span className="text-sm text-ivory/80">Description</span>
              <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Lien YouTube</span>
              <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Fichier audio (facultatif, 40 Mo maximum). Ne publiez que des enregistrements dont vous avez les droits.</span>
              <input type="file" accept="audio/*" onChange={(e) => setAudio(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm" /></label>
            {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
            <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Publication..." : "Publier"}</button>
          </form>

          <div className="space-y-3">
            <h2 className="text-2xl text-gold-light">Déjà publié</h2>
            {items.length === 0 && <p className="placeholder-note">Aucune prédication.</p>}
            {items.map((s) => (
              <div key={s.id} className="card flex items-center justify-between gap-4">
                <div>
                  <p>{s.title}</p>
                  <p className="text-xs text-ivory/60">{s.category}{s.preacher ? " · " + s.preacher : ""}{s.preached_on ? " · " + s.preached_on : ""}</p>
                </div>
                <button onClick={() => remove(s.id)} className="btn-outline shrink-0 px-4 py-2 text-xs">Supprimer</button>
              </div>
            ))}
          </div>
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
