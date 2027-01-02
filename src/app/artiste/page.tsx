"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Artist = { user_id: string; name: string; bio: string | null; status: string };
type Sub = { id: string; artist_id: string; title: string; category: string; audio_path: string; cover_path: string | null; status: string };
const STATUS: Record<string, string> = { en_attente: "En attente de validation", approuve: "Approuvé", publie: "Publié", refuse: "Refusé" };
const field = "mt-1 w-full rounded-2xl border border-gold/30 bg-white px-4 py-3";
const url = (p: string) => supabaseBrowser().storage.from("media").getPublicUrl(p).data.publicUrl;

export default function Page() {
  const [ready, setReady] = useState(false);
  const [uid, setUid] = useState("");
  const [admin, setAdmin] = useState(false);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const { data } = await sb.auth.getUser();
    if (data.user) {
      setUid(data.user.id);
      const [r, a, s] = await Promise.all([
        sb.from("user_roles").select("role"),
        sb.from("artists").select("user_id,name,bio,status").order("created_at", { ascending: false }),
        sb.from("track_submissions").select("id,artist_id,title,category,audio_path,cover_path,status").order("created_at", { ascending: false }),
      ]);
      setAdmin(Boolean(r.data?.some((x: { role: string }) => x.role === "super_admin" || x.role === "international")));
      setArtists((a.data ?? []) as Artist[]);
      setSubs((s.data ?? []) as Sub[]);
    }
    setReady(true);
  }, []);

  useEffect(() => { load(); }, [load]);

  const me = artists.find((a) => a.user_id === uid);

  async function demander(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabaseBrowser().from("artists").insert({ name: String(f.get("name")).trim(), bio: String(f.get("bio")).trim() || null });
    setMsg(error ? "Demande impossible." : "Demande envoyée.");
    load();
  }

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const audio = f.get("audio") as File;
    const cover = f.get("cover") as File;
    if (!/\.(mp3|wav)$/i.test(audio.name)) return setMsg("Choisissez un fichier MP3 ou WAV.");
    if (audio.size > 40 * 1024 * 1024) return setMsg("Le fichier dépasse 40 Mo.");
    if (cover.size > 5 * 1024 * 1024) return setMsg("La pochette dépasse 5 Mo.");
    setBusy(true);
    setMsg("Envoi en cours...");
    const storage = supabaseBrowser().storage.from("media");
    const wav = /\.wav$/i.test(audio.name);
    const audioPath = `artistes/${uid}/${Date.now()}.${wav ? "wav" : "mp3"}`;
    const coverPath = cover.size ? `artistes/${uid}/${Date.now()}-pochette.${cover.name.split(".").pop()}` : null;
    let failed = Boolean((await storage.upload(audioPath, audio, { contentType: wav ? "audio/wav" : "audio/mpeg" })).error);
    if (!failed && coverPath) failed = Boolean((await storage.upload(coverPath, cover, { contentType: cover.type })).error);
    if (!failed) {
      const { error } = await supabaseBrowser().from("track_submissions").insert({
        title: String(f.get("title")).trim(), category: String(f.get("category")), audio_path: audioPath, cover_path: coverPath, rights_declared: true,
      });
      failed = Boolean(error);
    }
    setBusy(false);
    if (failed) return setMsg("Envoi refusé. Vérifiez le format et réessayez.");
    form.reset();
    setMsg("Morceau envoyé. Il sera écouté avant publication.");
    load();
  }

  async function valider(id: string, status: string) {
    const { error } = await supabaseBrowser().from("artists").update({ status }).eq("user_id", id);
    if (error) return setMsg("Modification impossible.");
    load();
  }

  async function traiter(s: Sub, publish: boolean) {
    const sb = supabaseBrowser();
    if (publish) {
      if (!window.confirm("Avez-vous écouté le morceau et vérifié les droits ?")) return;
      const name = artists.find((a) => a.user_id === s.artist_id)?.name ?? "Artiste";
      const { error } = await sb.from("tracks").insert({
        title: s.title, artist: name, category: s.category, audio_path: s.audio_path, cover_path: s.cover_path,
        rights_confirmed: true, is_published: true, rights_holder: name, created_by: uid,
      });
      if (error) return setMsg("Publication impossible : " + error.message);
    }
    const { error } = await sb.from("track_submissions").update({ status: publish ? "publie" : "refuse" }).eq("id", s.id);
    setMsg(error ? "Modification impossible." : publish ? "Morceau publié sur CEN MUSIC." : "Morceau refusé.");
    load();
  }

  const mine = subs.filter((s) => s.artist_id === uid);

  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="text-3xl text-gold-light">CEN MUSIC · Artistes</h1>
      <p className="mb-6 mt-2 text-sm">Proposez vos chants chrétiens. Chaque artiste et chaque morceau sont validés avant publication.</p>
      {msg && <p className="mb-4 text-sm font-bold">{msg}</p>}
      {!ready && <p>Chargement...</p>}
      {ready && !uid && (
        <div className="card space-y-3">
          <p>Créez un compte ou connectez-vous pour devenir artiste.</p>
          <Link href="/inscription" className="btn-gold">Créer un compte</Link> <Link href="/connexion" className="btn-outline">Se connecter</Link>
        </div>
      )}

      {ready && uid && !me && (
        <form onSubmit={demander} className="card space-y-4">
          <h2 className="text-xl">Devenir artiste</h2>
          <label className="block text-sm">Nom d’artiste ou de chorale<input name="name" required minLength={2} maxLength={120} className={field} /></label>
          <label className="block text-sm">Présentation et contact<textarea name="bio" rows={4} maxLength={2000} className={field} /></label>
          <button type="submit" className="btn-gold w-full">Envoyer ma demande</button>
        </form>
      )}
      {me && <p className="card font-bold">{me.name} · {STATUS[me.status]}</p>}

      {me?.status === "approuve" && (
        <form onSubmit={envoyer} className="card mt-4 space-y-4">
          <h2 className="text-xl">Proposer un morceau</h2>
          <label className="block text-sm">Titre<input name="title" required maxLength={160} className={field} /></label>
          <label className="block text-sm">Catégorie
            <select name="category" className={field}>
              <option value="louange">Louange</option><option value="adoration">Adoration</option>
              <option value="musique_chretienne">Musique chrétienne</option><option value="chorale">Chorale</option>
            </select></label>
          <label className="block text-sm">Fichier MP3 ou WAV (40 Mo maximum)<input name="audio" type="file" required className="mt-2 block w-full" /></label>
          <label className="block text-sm">Pochette (facultatif)<input name="cover" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 block w-full" /></label>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" required className="mt-1 h-4 w-4" />Je détiens les droits de ce morceau et j’autorise CEN MUSIC à le diffuser.</label>
          <button type="submit" disabled={busy} className="btn-gold w-full">Envoyer le morceau</button>
        </form>
      )}
      {mine.length > 0 && (
        <section className="mt-6 space-y-2">
          <h2 className="text-xl">Mes envois</h2>
          {mine.map((s) => <p key={s.id} className="card">{s.title} · {STATUS[s.status]}</p>)}
        </section>
      )}

      {admin && (
        <section className="mt-10 space-y-3">
          <h2 className="text-2xl text-gold-light">Administration</h2>
          {artists.length === 0 && <p className="placeholder-note">Aucune demande d’artiste.</p>}
          {artists.map((a) => (
            <article key={a.user_id} className="card space-y-2">
              <p className="font-bold">{a.name} · {STATUS[a.status]}</p>
              <p className="whitespace-pre-line text-sm">{a.bio}</p>
              <div className="flex gap-2">
                {a.status !== "approuve" && <button type="button" onClick={() => valider(a.user_id, "approuve")} className="btn-gold px-4 py-2 text-xs">Approuver</button>}
                {a.status !== "refuse" && <button type="button" onClick={() => valider(a.user_id, "refuse")} className="btn-outline px-4 py-2 text-xs">Refuser ou suspendre</button>}
              </div>
            </article>
          ))}
          {subs.filter((s) => s.status === "en_attente").map((s) => (
            <article key={s.id} className="card space-y-2">
              <p className="font-bold">{s.title} · {artists.find((a) => a.user_id === s.artist_id)?.name}</p>
              <audio controls preload="none" src={url(s.audio_path)} className="w-full" />
              <div className="flex gap-2">
                <button type="button" onClick={() => traiter(s, true)} className="btn-gold px-4 py-2 text-xs">Publier</button>
                <button type="button" onClick={() => traiter(s, false)} className="btn-outline px-4 py-2 text-xs">Refuser</button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
