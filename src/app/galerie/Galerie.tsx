"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { supabaseBrowser } from "@/lib/supabase";

export type Photo = {
  key: string; id: string | null; file: string | null; path: string; src: string;
  alt: string; caption: string; category: string; w?: number; h?: number;
};

async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("image"))), "image/jpeg", 0.85));
}

const btn = { background: "rgba(255,255,255,0.15)", color: "#fff", padding: "10px 16px", borderRadius: 999 };
const main = { background: "#5B21B6", color: "#fff", padding: "10px 16px", borderRadius: 999 };

export default function Galerie({ photos }: { photos: Photo[] }) {
  const [list, setList] = useState(photos);
  const [open, setOpen] = useState<number | null>(null);
  const [play, setPlay] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [removed, setRemoved] = useState<Photo | null>(null);
  const touch = useRef(0);
  const count = list.length;
  const cur = open === null ? null : list[open];

  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser();
      const { data } = await sb.auth.getUser();
      if (!data.user) return;
      const { data: roles } = await sb.from("user_roles").select("role");
      const ok = (roles ?? []).some((r: { role: string }) => r.role === "super_admin" || r.role === "international");
      if (ok) setUserId(data.user.id);
    })();
  }, []);

  const move = useCallback((step: number) => {
    setEdit(false);
    setMsg("");
    setOpen((i) => (i === null || count === 0 ? i : (i + step + count) % count));
  }, [count]);

  function close() {
    setOpen(null);
    setPlay(false);
    setEdit(false);
    setMsg("");
  }

  useEffect(() => {
    if (!play || edit || open === null) return;
    const t = setTimeout(() => move(1), 4000);
    return () => clearTimeout(t);
  }, [play, edit, open, move]);

  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(null); setPlay(false); }
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
  }, [open, move]);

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
    setMsg("Photo remplacée.");
  });

  const remove = (p: Photo) => {
    if (!window.confirm("Retirer cette photo de la galerie ?")) return;
    run(async () => {
      await save(p, true);
      setList((l) => l.filter((x) => x.key !== p.key));
      setRemoved(p);
      close();
    });
  };

  const restore = (p: Photo) => run(async () => {
    await save(p, false);
    setList((l) => [...l, p]);
    setRemoved(null);
    setMsg("");
  });

  const groups = [...new Set(list.map((p) => p.category))];

  return (
    <>
      <style>{`@keyframes fondu{from{opacity:0;transform:scale(1.03)}to{opacity:1;transform:scale(1)}}`}</style>
      {count > 0 && (
        <button type="button" className="btn-gold mb-10" onClick={() => { setOpen(0); setPlay(true); }}>▶ Voir le diaporama</button>
      )}
      {removed && (
        <p className="placeholder-note mb-8">Photo retirée.{" "}
          <button type="button" className="underline" disabled={busy} onClick={() => restore(removed)}>Annuler</button>
        </p>
      )}

      {groups.map((g) => (
        <section key={g} className="mb-14">
          <h2 className="mb-6 text-2xl text-gold-light">{g}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((p, i) => p.category !== g ? null : (
              <figure key={p.key} className="card overflow-hidden p-0">
                <button type="button" className="block w-full" onClick={() => setOpen(i)} aria-label={"Agrandir : " + p.alt}>
                  {p.src.startsWith("/") ? (
                    <Image src={p.src} alt={p.alt} width={p.w ?? 1200} height={p.h ?? 800} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="h-auto w-full" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.src} alt={p.alt} loading="lazy" className="h-auto w-full" />
                  )}
                </button>
                {p.caption && <figcaption className="p-4 text-sm text-ivory/80">{p.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      ))}

      {cur && open !== null && (
        <div
          role="dialog" aria-modal="true"
          style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#0b0714", color: "#fff", display: "flex", flexDirection: "column", padding: "calc(env(safe-area-inset-top) + 12px) 12px 24px", overflowY: "auto" }}
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            const d = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(d) > 50) move(d < 0 ? 1 : -1);
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>{open + 1} / {count}</span>
            <button type="button" style={btn} onClick={close}>✕ Fermer</button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={cur.src} src={cur.src} alt={cur.alt} style={{ maxWidth: "100%", maxHeight: "65vh", objectFit: "contain", margin: "auto", animation: "fondu .6s ease" }} />
          <p style={{ textAlign: "center", margin: "12px 0" }}>{cur.caption}</p>
          <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap" }}>
            <button type="button" style={btn} onClick={() => move(-1)}>‹ Avant</button>
            <button type="button" style={main} onClick={() => setPlay(!play)}>{play ? "❚❚ Pause" : "▶ Diaporama"}</button>
            <button type="button" style={btn} onClick={() => move(1)}>Après ›</button>
          </div>

          {userId && (
            <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
              <button type="button" style={btn} onClick={() => { setPlay(false); setEdit(!edit); setText(cur.caption); }}>✏️ Modifier</button>
              <button type="button" style={btn} disabled={busy} onClick={() => remove(cur)}>🗑️ Supprimer</button>
            </div>
          )}
          {userId && edit && (
            <div style={{ marginTop: 12, display: "grid", gap: 10, maxWidth: 480, width: "100%", alignSelf: "center" }}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Légende" style={{ padding: 12, borderRadius: 8, background: "#fff", color: "#111" }} />
              <button type="button" style={main} disabled={busy} onClick={() => saveText(cur)}>Enregistrer la légende</button>
              <label>Remplacer la photo :
                <input type="file" accept="image/*" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) replace(cur, f); }} />
              </label>
            </div>
          )}
          {msg && <p style={{ textAlign: "center", marginTop: 10 }}>{msg}</p>}
        </div>
      )}
    </>
  );
}
