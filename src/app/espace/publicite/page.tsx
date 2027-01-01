"use client";

import { useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

export default function Page() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [msg, setMsg] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    if (link && !link.startsWith("https://")) return setMsg("Le lien doit commencer par https://");
    setMsg("Envoi en cours...");
    const sb = supabaseBrowser();
    const path = `site/pub-${Date.now()}.${file.name.split(".").pop()}`;
    const up = await sb.storage.from("media").upload(path, file, { contentType: file.type });
    if (up.error) return setMsg("Envoi refusé. Connectez-vous en super administrateur.");
    const { error } = await sb.from("site_settings").upsert({ key: "publicite", value: { image_path: path, title, link } });
    setMsg(error ? "Enregistrement impossible." : "Publicité publiée. Visible dans une minute.");
  }

  async function remove() {
    const { error } = await supabaseBrowser().from("site_settings").upsert({ key: "publicite", value: {} });
    setMsg(error ? "Retrait impossible." : "Publicité retirée.");
  }

  const field = "mt-1 w-full rounded-2xl border border-gold/30 bg-white px-4 py-3";
  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="mb-6 text-3xl text-gold-light">Publicité</h1>
      <form onSubmit={save} className="card space-y-4">
        <label className="block text-sm">Image
          <input type="file" accept="image/*" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full" /></label>
        <label className="block text-sm">Titre (facultatif)
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={field} /></label>
        <label className="block text-sm">Lien (facultatif)
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className={field} /></label>
        <button type="submit" className="btn-gold w-full">Publier</button>
        <button type="button" onClick={remove} className="btn-outline w-full">Retirer la publicité</button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>
      <Link href="/espace" className="btn-outline mt-6">Retour à mon espace</Link>
    </main>
  );
}
