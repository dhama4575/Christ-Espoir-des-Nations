"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

function url(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/media/${path}`;
}

export default function HeroAdmin() {
  const [path, setPath] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("site_settings").select("value").eq("key", "hero").maybeSingle();
    setPath(((data as { value: { video_path?: string | null } } | null)?.value?.video_path) ?? null);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    try {
      if (file.size > 15 * 1024 * 1024) throw new Error("La vidéo dépasse 15 Mo. Compressez-la d'abord.");
      const ext = file.type === "video/webm" ? "webm" : "mp4";
      const p = `site/hero-${Date.now()}.${ext}`;
      const up = await sb.storage.from("media").upload(p, file, { contentType: file.type || "video/mp4" });
      if (up.error) throw up.error;
      const r = await sb.from("site_settings").upsert({ key: "hero", value: { video_path: p } }, { onConflict: "key" });
      if (r.error) throw r.error;
      if (path) await sb.storage.from("media").remove([path]);
      setFile(null);
      setMsg("Vidéo d'accueil enregistrée. Elle apparaît en moins d'une minute.");
      await load();
    } catch (err) {
      setMsg("Envoi impossible : " + (err instanceof Error ? err.message : "erreur"));
    }
    setBusy(false);
  }

  async function remove() {
    if (!path || !window.confirm("Retirer la vidéo d'accueil ?")) return;
    const sb = supabaseBrowser();
    await sb.from("site_settings").upsert({ key: "hero", value: { video_path: null } }, { onConflict: "key" });
    await sb.storage.from("media").remove([path]);
    setMsg("Vidéo retirée.");
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="card space-y-3">
        <h2 className="text-2xl text-gold-light">Vidéo de la page d'accueil</h2>
        <p className="text-sm text-ivory/70">Une courte vidéo en boucle, sans son, derrière la bannière. Utilisez une vraie vidéo du ministère : 10 à 20 secondes, format MP4, 15 Mo maximum. Elle ne se lance pas sur les connexions très lentes ou en mode économie de données.</p>
        {path ? (
          <div className="space-y-3">
            <video src={url(path)} controls muted playsInline className="w-full rounded-xl" />
            <button onClick={remove} className="btn-outline">Retirer la vidéo</button>
          </div>
        ) : (
          <p className="placeholder-note">Aucune vidéo pour le moment : la bannière affiche l'image du thème.</p>
        )}
      </div>
      <form onSubmit={upload} className="card space-y-4">
        <label className="block"><span className="text-sm text-ivory/80">{path ? "Remplacer par une nouvelle vidéo" : "Choisir la vidéo"}</span>
          <input type="file" required accept="video/mp4,video/webm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm" /></label>
        {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
        <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Envoi en cours..." : "Enregistrer la vidéo"}</button>
      </form>
    </div>
  );
}
