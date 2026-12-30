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
    return () => clearTimeout(
