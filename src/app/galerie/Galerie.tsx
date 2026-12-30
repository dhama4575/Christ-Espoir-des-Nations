"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { supabaseBrowser } from "@/lib/supabase";

export type Photo = {
  key: string; id: string | null; file: string | null; path: string; src: string;
  alt: string; caption: string; category: string; w?: number; h?: number;
};

type Row = { id: string; caption: string | null; storage_path: string; hidden: boolean; source_file: string | null };

async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("image"))), "image/jpeg", 0.85));
}

const round = "flex h-11 w-11 items-center justify-center rounded-full text-xl text-white";
const glass = { background: "rgba(255,255,255,0.14)" };
const purple = { background: "#5B21B6", color: "#fff" };

export default function Galerie({ photos }: { photos: Photo[] }) {
  const [list, setList] = useState(photos);
  const [cat, setCat] = useState("Tout");
  const [open, setOpen] = useState<number | null>(null);
  const [play, setPlay] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [removed, setRemoved] = useState<Photo | null>(null);
  const touch = useRef({ x: 0, y: 0 });

  const cats = ["Tout", ...new Set(list.map((p) => p.category))];
  const shown = cat === "Tout" ? list : list.filter((p) => p.category === cat);
  const count = shown.length;
  const cur = open === null ? null : shown[open] ?? null;

  // Administrateur : charge tout de suite les derniers changements
  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser();
      const { data } = await sb.auth.getUser();
      if (!data.user) return;
      const { data: roles } = await sb.from("user_roles").select("role");
      if (!(roles ?? []).some((r: { role: string }) => r.role === "super_admin" || r.role === "international")) return;
      setUserId(data.user.id);
      const res = await sb.from("gallery_photos").select("id,caption,storage_path,hidden,source_file");
      const rows = (res.data ?? []) as Row[];
      setList((l) => l.flatMap((p) => {
        const r = rows.find((x) => (p.file ? x.source_file === p.file : x.id === p.id));
        if (!r) return [p];
        if (r.hidden) return [];
        const src = r.storage_path.startsWith("/")
          ? r.storage_path
          : sb.storage.from("media").getPublicUrl(r.storage_path).data.publicUrl;
        return [{ ...p, id: r.id, caption: r.caption ?? "", path: r.storage_path, src }];
      }));
    })();
  }, []);

  const move = useCallback((step: number) => {
    setEdit(false);
    setMsg("");
    setOpen((i) => (i === null || count === 0 ? i : (i + step + count) % count));
  }, [count]);

  const close = useCallback(() => {
    setOpen(null);
    setPlay(false);
    setEdit(false);
    setMsg("");
  }, []);

  useEffect(() => {
    if (!play || edit || open === null) return;
    const t = setTimeout(() => move(1), 5000);
    return () => clearTimeout(t);
  }, [play, edit, open, move]);

  const isOpen = open !== null;
  useEffect(() => {
    if (!isOpen) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
  }, [isOpen, move, close]);

  // Prépare la photo suivante pour éviter les écrans vides
  useEffect(() => {
    if (open === null || count < 2) return;
    new window.Image().src = shown[(open + 1) % count].src;
  }, [open, count, shown]);

  async function save(p: Photo, hidden: boolean) {
    const sb = supabaseBrowser();
    const row = { category: p.category, caption: p.caption || null, storage_path: p.path, hidden };
    const res = p.file
      ? await sb.from("gallery_photos").upsert({ ...row, source_file: p.file, created_by: userId }, { onConflict: "source_file" }).select("id")
      : await sb.from("gallery_photos").update(row).eq("id", p.id).select("id");
    if (res.error || !res.data?.length) throw new Error(res.error?.message ?? "refusé");
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMsg("Patientez...");
    try {
      await action();
    } catch (e) {
      setMsg("Impossible : " + (e instanceof Error ? e.message : "erreur"));
    }
    setBusy(false);
  }

  const update = (p: Photo) => setList((l) => l.map((x) => (x.key === p.key ? p : x)));

  const saveText = (p: Photo) => run(async () => {
    const next = { ...p, caption: text.trim() };
    await save(next, false);
    update(next);
    setEdit(false);
    setMsg("Légende enregistrée.");
  });

  const replace = (p: Photo, file: File) => run(async () => {
    const sb = supabaseBrowser();
    const path = `national/galerie/${Date.now()}.jpg`;
    const up = await sb.storage.from("media").upload(path, await shrink(file), { contentType: "image/jpeg" });
    if (up.error) throw up.error;
    const next = { ...p, path, src: sb.storage.from("media").getPublicUrl(path).data.publicUrl };
    await save(next, false);
    update(next);
    setEdit(false);
    setMsg("Photo remplacée.");
  });

  const remove = (p: Photo) => {
    if (!window.confirm("Retirer cette photo de la galerie ?")) return;
    run(async () => {
      await save(p, true);
      close();
      setList((l) => l.filter((x) => x.key !== p.key));
      setRemoved(p);
    });
  };

  const restore = (p: Photo) => run(async () => {
    await save(p, false);
    setList((l) => [p, ...l]);
    setRemoved(null);
    setMsg("");
  });

  return (
    <>
      <style>{`@keyframes fondu{from{opacity:0}to{opacity:1}}`}</style>

      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {cats.map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)}
            className="shrink-0 rounded-full border px-4 py-2 text-sm"
            style={c === cat ? { ...purple, borderColor: "#5B21B6" } : { borderColor: "#C9A227" }}>
            {c}
          </button>
        ))}
      </div>

      <div className="mb-6 flex items-center justify-between gap-3">
        <span className="text-sm text-ivory/60">{count} photo{count > 1 ? "s" : ""}</span>
        {count > 0 && (
          <button type="button" className="rounded-full px-5 py-2 text-sm font-semibold" style={purple}
            onClick={() => { setOpen(0); setPlay(true); }}>▶ Diaporama</button>
        )}
      </div>

      {removed && (
        <p className="placeholder-note mb-6">Photo retirée.{" "}
          <button type="button" className="underline" disabled={busy} onClick={() => restore(removed)}>Annuler</button>
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-3">
        {shown.map((p, i) => (
          <button key={p.key} type="button" onClick={() => setOpen(i)} aria-label={"Agrandir : " + p.alt}
            className="group relative block aspect-square overflow-hidden rounded-xl bg-black/5 shadow-sm">
            {p.src.startsWith("/") ? (
              <Image src={p.src} alt={p.alt} fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover transition duration-500 group-hover:scale-105" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.src} alt={p.alt} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            )}
            {p.caption && (
              <span className="absolute inset-x-0 bottom-0 truncate px-3 pb-2 pt-8 text-left text-xs text-white"
                style={{ background: "linear-gradient(transparent, rgba(0,0,0,0.75))" }}>{p.caption}</span>
            )}
          </button>
        ))}
      </div>

      {cur && open !== null && createPortal(
        <div role="dialog" aria-modal="true" className="fixed inset-0 flex flex-col text-white"
          style={{ zIndex: 9999, background: "#000", height: "100dvh", paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
          <div className="flex items-center justify-between px-3 py-2">
            <button type="button" className={round} style={glass} onClick={close} aria-label="Fermer">✕</button>
            <span className="text-sm">{open + 1} / {count}</span>
            <button type="button" className={round} style={glass} onClick={() => { setEdit(false); setPlay(!play); }} aria-label={play ? "Pause" : "Lecture"}>
              {play ? "❚❚" : "▶"}
            </button>
          </div>

          <div className="relative min-h-0 flex-1"
            onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - touch.current.x;
              const dy = e.changedTouches[0].clientY - touch.current.y;
              if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
            }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={cur.src} src={cur.src} alt={cur.alt} className="absolute inset-0 h-full w-full object-contain" style={{ animation: "fondu .7s ease" }} />
            {count > 1 && (
              <>
                <button type="button" className={round + " absolute left-2 top-1/2 -translate-y-1/2"} style={glass} onClick={() => move(-1)} aria-label="Photo précédente">‹</button>
                <button type="button" className={round + " absolute right-2 top-1/2 -translate-y-1/2"} style={glass} onClick={() => move(1)} aria-label="Photo suivante">›</button>
              </>
            )}
          </div>

          <div className="px-4 py-3 text-center">
            <p className="text-sm">{cur.caption}</p>
            <p className="text-xs" style={{ color: "#C9A227" }}>{cur.category}</p>
            {msg && <p className="mt-2 text-sm">{msg}</p>}

            {userId && !edit && (
              <div className="mt-3 flex justify-center gap-3">
                <button type="button" className="rounded-full px-5 py-2 text-sm" style={glass} onClick={() => { setPlay(false); setText(cur.caption); setEdit(true); }}>Modifier</button>
                <button type="button" className="rounded-full px-5 py-2 text-sm" style={{ background: "rgba(220,38,38,0.35)" }} disabled={busy} onClick={() => remove(cur)}>Supprimer</button>
              </div>
            )}
            {userId && edit && (
              <div className="mx-auto mt-3 grid max-w-md gap-3">
                <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Légende" className="w-full rounded-lg px-4 py-3" style={{ background: "#fff", color: "#111", fontSize: 16 }} />
                <div className="flex justify-center gap-3">
                  <button type="button" className="rounded-full px-5 py-2 text-sm" style={purple} disabled={busy} onClick={() => saveText(cur)}>Enregistrer</button>
                  <button type="button" className="rounded-full px-5 py-2 text-sm" style={glass} onClick={() => setEdit(false)}>Annuler</button>
                </div>
                <label className="text-sm underline">Remplacer la photo
                  <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) replace(cur, f); }} />
                </label>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
