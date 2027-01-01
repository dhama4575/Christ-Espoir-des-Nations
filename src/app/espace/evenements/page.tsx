"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Ev = { id: string; title: string; starts_at: string; location: string | null; image_path: string | null };
const field = "mt-1 w-full rounded-2xl border border-gold/30 bg-white px-4 py-3";
const vide = { title: "", date: "", location: "", description: "" };

export default function Page() {
  const [f, setF] = useState(vide);
  const [file, setFile] = useState<File | null>(null);
  const [list, setList] = useState<Ev[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("events").select("id,title,starts_at,location,image_path").order("starts_at", { ascending: false }).limit(50);
    setList((data ?? []) as Ev[]);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function publier(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulaire = e.currentTarget;
    const sb = supabaseBrowser();
    const { data } = await sb.auth.getUser();
    if (!data.user) return setMsg("Connectez-vous d’abord.");
    setBusy(true);
    setMsg("Envoi en cours...");
    let image_path: string | null = null;
    if (file) {
      image_path = `site/evenement-${Date.now()}.${file.name.split(".").pop()}`;
      const up = await sb.storage.from("media").upload(image_path, file, { contentType: file.type });
      if (up.error) { setBusy(false); return setMsg("Affiche refusée. Connectez-vous en super administrateur."); }
    }
    const { error } = await sb.from("events").insert({
      title: f.title.trim(), starts_at: new Date(f.date).toISOString(),
      location: f.location.trim() || null, description: f.description.trim() || null,
      image_path, created_by: data.user.id,
    });
    setBusy(false);
    if (error) return setMsg("Publication refusée. Connectez-vous en super administrateur.");
    setF(vide);
    setFile(null);
    formulaire.reset();
    setMsg("Événement publié.");
    load();
  }

  async function supprimer(ev: Ev) {
    if (!window.confirm(`Supprimer « ${ev.title} » ?`)) return;
    const sb = supabaseBrowser();
    const { data, error } = await sb.from("events").delete().eq("id", ev.id).select("id");
    if (error || !data?.length) return setMsg("Suppression refusée.");
    if (ev.image_path) await sb.storage.from("media").remove([ev.image_path]);
    load();
  }

  const set = (k: keyof typeof vide) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="mb-6 text-3xl text-gold-light">Événements</h1>
      <form onSubmit={publier} className="card space-y-4">
        <label className="block text-sm">Titre
          <input required value={f.title} onChange={set("title")} className={field} /></label>
        <label className="block text-sm">Date et heure
          <input type="datetime-local" required value={f.date} onChange={set("date")} className={field} /></label>
        <label className="block text-sm">Lieu
          <input value={f.location} onChange={set("location")} className={field} /></label>
        <label className="block text-sm">Description
          <textarea rows={4} value={f.description} onChange={set("description")} className={field} /></label>
        <label className="block text-sm">Affiche (facultatif)
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full" /></label>
        <button type="submit" disabled={busy} className="btn-gold w-full">Publier</button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>

      <section className="mt-8 space-y-3">
        {list.map((ev) => (
          <article key={ev.id} className="card space-y-2">
            <h2 className="font-bold">{ev.title}</h2>
            <p className="text-xs">{new Date(ev.starts_at).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}{ev.location ? " · " + ev.location : ""}</p>
            <button type="button" onClick={() => supprimer(ev)} className="btn-outline">Supprimer</button>
          </article>
        ))}
      </section>
      <Link href="/espace" className="btn-outline mt-6">Retour à mon espace</Link>
    </main>
  );
}
