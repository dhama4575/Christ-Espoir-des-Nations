"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

type Photo = { id: string; category: string; caption: string | null; storage_path: string };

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
function url(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/media/${path}`;
}

export default function GalleryAdmin({ userId }: { userId: string }) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [category, setCategory] = useState("");
  const [caption, setCaption] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("gallery_photos").select("id,category,caption,storage_path").order("created_at", { ascending: false }).limit(200);
    setPhotos((data ?? []) as Photo[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const cats = [...new Set(photos.map((p) => p.category))];

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    try {
      const path = `galerie/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const up = await sb.storage.from("media").upload(path, await shrink(file, 1600), { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      const { error } = await sb.from("gallery_photos").insert({
        category: category.trim(), caption: caption.trim() || null, storage_path: path, created_by: userId,
      });
      if (error) throw error;
      setCaption(""); setFile(null);
      setMsg("Photo ajoutée à la galerie.");
      await load();
    } catch (err) {
      setMsg("Ajout impossible : " + (err instanceof Error ? err.message : "erreur"));
    }
    setBusy(false);
  }

  async function remove(p: Photo) {
    if (!window.confirm("Supprimer cette photo ?")) return;
    const sb = supabaseBrowser();
    const { error } = await sb.from("gallery_photos").delete().eq("id", p.id);
    if (error) return setMsg("Suppression impossible.");
    await sb.storage.from("media").remove([p.storage_path]);
    await load();
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <div className="space-y-8">
      <p className="placeholder-note">Les 8 premières photos de la galerie sont encore dans le code du site. Les nouvelles photos ajoutées ici s'affichent à la suite, dans leur catégorie.</p>
      <form onSubmit={add} className="card space-y-5">
        <h2 className="text-2xl text-gold-light">Ajouter une photo</h2>
        <label className="block"><span className="text-sm text-ivory/80">Catégorie (par exemple : Citations, Annonces, Cultes, Conférences)</span>
          <input required list="gallery-cats" value={category} onChange={(e) => setCategory(e.target.value)} className={field} />
          <datalist id="gallery-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist></label>
        <label className="block"><span className="text-sm text-ivory/80">Légende (facultatif)</span>
          <input value={caption} onChange={(e) => setCaption(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Photo</span>
          <input type="file" required accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm" /></label>
        {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
        <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Envoi..." : "Ajouter à la galerie"}</button>
      </form>

      <div className="space-y-3">
        <h2 className="text-2xl text-gold-light">Photos ajoutées</h2>
        {photos.length === 0 && <p className="placeholder-note">Aucune photo ajoutée ici pour le moment.</p>}
        <div className="grid grid-cols-2 gap-3">
          {photos.map((p) => (
            <div key={p.id} className="card p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url(p.storage_path)} alt={p.caption ?? ""} loading="lazy" className="h-32 w-full rounded-lg object-cover" />
              <p className="mt-2 truncate text-xs text-ivory/70">{p.category}{p.caption ? " · " + p.caption : ""}</p>
              <button onClick={() => remove(p)} className="btn-outline mt-2 w-full px-3 py-2 text-xs">Supprimer</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
