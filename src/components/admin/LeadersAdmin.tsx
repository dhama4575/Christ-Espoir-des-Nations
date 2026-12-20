"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";
import { LEADERS } from "@/lib/site";

type Leader = { id: string; full_name: string; title: string; photo_path: string | null; sort_order: number };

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
function photoUrl(path: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return path && base ? `${base}/storage/v1/object/public/media/${path}` : null;
}

export default function LeadersAdmin() {
  const [items, setItems] = useState<Leader[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("leaders").select("id,full_name,title,photo_path,sort_order").is("church_id", null).order("sort_order");
    setItems((data ?? []) as Leader[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  function reset() { setEditing(null); setName(""); setRole(""); setFile(null); }

  async function importCurrent() {
    setBusy(true);
    const rows = LEADERS.map((l, i) => ({ full_name: l.name, title: l.role, sort_order: i, is_published: true, church_id: null }));
    const { error } = await supabaseBrowser().from("leaders").insert(rows);
    setBusy(false);
    setMsg(error ? "Import impossible." : "La liste actuelle a été importée. Vous pouvez maintenant la modifier.");
    await load();
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    try {
      let photo: string | undefined;
      if (file) {
        photo = `organisation/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const up = await sb.storage.from("media").upload(photo, await shrink(file, 800), { contentType: "image/jpeg" });
        if (up.error) throw up.error;
      }
      const base = { full_name: name.trim(), title: role.trim(), ...(photo ? { photo_path: photo } : {}) };
      const r = editing
        ? await sb.from("leaders").update(base).eq("id", editing)
        : await sb.from("leaders").insert({ ...base, church_id: null, is_published: true, sort_order: items.length ? Math.max(...items.map((i) => i.sort_order)) + 1 : 0 });
      if (r.error) throw r.error;
      reset();
      setMsg("Responsable enregistré.");
      await load();
    } catch (err) {
      setMsg("Enregistrement impossible : " + (err instanceof Error ? err.message : "erreur"));
    }
    setBusy(false);
  }

  async function move(i: number, step: number) {
    const j = i + step;
    if (j < 0 || j >= items.length) return;
    const a = items[i];
    const b = items[j];
    const sb = supabaseBrowser();
    await sb.from("leaders").update({ sort_order: b.sort_order }).eq("id", a.id);
    await sb.from("leaders").update({ sort_order: a.sort_order }).eq("id", b.id);
    await load();
  }
  async function remove(l: Leader) {
    if (!window.confirm("Retirer ce responsable ?")) return;
    const sb = supabaseBrowser();
    const { error } = await sb.from("leaders").delete().eq("id", l.id);
    if (error) return setMsg("Suppression impossible.");
    if (l.photo_path) await sb.storage.from("media").remove([l.photo_path]);
    await load();
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <div className="space-y-8">
      {items.length === 0 && (
        <div className="card space-y-3">
          <p>La liste des responsables est encore dans le code du site. Importez-la pour pouvoir la modifier ici.</p>
          <button onClick={importCurrent} disabled={busy} className="btn-gold disabled:opacity-60">Importer la liste actuelle</button>
        </div>
      )}
      <form onSubmit={save} className="card space-y-5">
        <h2 className="text-2xl text-gold-light">{editing ? "Modifier le responsable" : "Ajouter un responsable"}</h2>
        <label className="block"><span className="text-sm text-ivory/80">Nom et titre (par exemple : Pasteur Aimé Neville NDONG)</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Fonction (par exemple : Directeur régional de la jeunesse)</span>
          <input required value={role} onChange={(e) => setRole(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Photographie (facultatif)</span>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm" /></label>
        {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn-gold disabled:opacity-60">Enregistrer</button>
          {editing && <button type="button" onClick={reset} className="btn-outline">Annuler</button>}
        </div>
      </form>

      <div className="space-y-3">
        <h2 className="text-2xl text-gold-light">Organigramme</h2>
        {items.map((l, i) => {
          const img = photoUrl(l.photo_path);
          return (
            <div key={l.id} className="card flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {img ? <img src={img} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-full border border-gold object-cover" /> : <div className="h-14 w-14 shrink-0 rounded-full border border-gold/40 bg-bordeaux/40" />}
              <div className="min-w-0 grow">
                <p className="truncate text-lg text-gold-light">{l.full_name}</p>
                <p className="truncate text-sm text-ivory/70">{l.title}</p>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <div className="flex gap-1">
                  <button onClick={() => move(i, -1)} aria-label="Monter" className="h-8 w-8 rounded-full border border-bordeaux/40 text-bordeaux">↑</button>
                  <button onClick={() => move(i, 1)} aria-label="Descendre" className="h-8 w-8 rounded-full border border-bordeaux/40 text-bordeaux">↓</button>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditing(l.id); setName(l.full_name); setRole(l.title); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="btn-outline px-2 py-1 text-[11px]">Modifier</button>
                  <button onClick={() => remove(l)} className="btn-outline px-2 py-1 text-[11px]">Retirer</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
