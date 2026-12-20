"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

type Theme = { id: string; title: string; period: string | null; description: string | null; cover_path: string | null; is_current: boolean };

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
function imgUrl(path: string | null, current: boolean): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (path && base) return `${base}/storage/v1/object/public/media/${path}`;
  return current ? "/themes/sacerdoce-royaute-2027-2029.jpeg" : null;
}

export default function ThemesAdmin() {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [period, setPeriod] = useState("");
  const [description, setDescription] = useState("");
  const [current, setCurrent] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("themes").select("id,title,period,description,cover_path,is_current").order("is_current", { ascending: false }).order("created_at", { ascending: false });
    setThemes((data ?? []) as Theme[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  function reset() { setEditing(null); setTitle(""); setPeriod(""); setDescription(""); setCurrent(false); setFile(null); }
  function edit(t: Theme) {
    setEditing(t.id); setTitle(t.title); setPeriod(t.period ?? ""); setDescription(t.description ?? ""); setCurrent(t.is_current); setFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    try {
      let coverPath: string | undefined;
      if (file) {
        coverPath = `themes/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const up = await sb.storage.from("media").upload(coverPath, await shrink(file, 1600), { contentType: "image/jpeg" });
        if (up.error) throw up.error;
      }
      if (current) await sb.from("themes").update({ is_current: false }).eq("is_current", true);
      const values = {
        title: title.trim(), period: period.trim() || null, description: description.trim() || null, is_current: current,
        ...(coverPath ? { cover_path: coverPath } : {}),
      };
      const r = editing ? await sb.from("themes").update(values).eq("id", editing) : await sb.from("themes").insert(values);
      if (r.error) throw r.error;
      reset();
      setMsg("Thème enregistré.");
      await load();
    } catch (err) {
      setMsg("Enregistrement impossible : " + (err instanceof Error ? err.message : "erreur"));
    }
    setBusy(false);
  }

  async function makeCurrent(t: Theme) {
    const sb = supabaseBrowser();
    await sb.from("themes").update({ is_current: false }).eq("is_current", true);
    const { error } = await sb.from("themes").update({ is_current: true }).eq("id", t.id);
    setMsg(error ? "Modification impossible." : "Thème actuel mis à jour.");
    await load();
  }
  async function remove(t: Theme) {
    if (!window.confirm("Supprimer ce thème ?")) return;
    const sb = supabaseBrowser();
    const { error } = await sb.from("themes").delete().eq("id", t.id);
    if (error) return setMsg("Suppression impossible.");
    if (t.cover_path) await sb.storage.from("media").remove([t.cover_path]);
    await load();
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <div className="space-y-8">
      <form onSubmit={save} className="card space-y-5">
        <h2 className="text-2xl text-gold-light">{editing ? "Modifier le thème" : "Ajouter un thème prophétique"}</h2>
        <label className="block"><span className="text-sm text-ivory/80">Titre du thème</span>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Période (par exemple 2027-2029). Ne l'écrivez que si vous la connaissez.</span>
          <input value={period} onChange={(e) => setPeriod(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Explication du thème</span>
          <textarea rows={5} value={description} onChange={(e) => setDescription(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Visuel officiel (image){editing ? " : laissez vide pour garder l'actuel" : ""}</span>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm" /></label>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={current} onChange={(e) => setCurrent(e.target.checked)} className="h-4 w-4" />
          C'est le thème actuel (mis en avant sur le site)
        </label>
        {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn-gold disabled:opacity-60">{busy ? "Enregistrement..." : "Enregistrer"}</button>
          {editing && <button type="button" onClick={reset} className="btn-outline">Annuler</button>}
        </div>
      </form>

      <div className="space-y-3">
        <h2 className="text-2xl text-gold-light">Thèmes enregistrés</h2>
        {themes.length === 0 && <p className="placeholder-note">Aucun thème.</p>}
        {themes.map((t) => {
          const img = imgUrl(t.cover_path, t.is_current);
          return (
            <div key={t.id} className="card space-y-3">
              <div className="flex gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {img && <img src={img} alt="" loading="lazy" className="h-20 w-28 shrink-0 rounded-lg object-cover" />}
                <div>
                  <p className="text-lg text-gold-light">{t.title}{t.period ? " (" + t.period + ")" : ""}</p>
                  {t.is_current && <p className="text-sm font-semibold text-gold-dark">● Thème actuel</p>}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => edit(t)} className="btn-outline px-4 py-2 text-xs">Modifier</button>
                {!t.is_current && <button onClick={() => makeCurrent(t)} className="btn-gold px-4 py-2 text-xs">Définir comme thème actuel</button>}
                <button onClick={() => remove(t)} className="btn-outline px-4 py-2 text-xs">Supprimer</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
