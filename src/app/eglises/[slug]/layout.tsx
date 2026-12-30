"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";

type Church = { id: string; slug: string; name: string; whatsapp: string | null };
type Post = { id: string; body: string | null; images: string[]; video_path: string | null; category: string; is_story: boolean; like_count: number; created_at: string };
type Com = { id: string; post_id: string; name: string; body: string };
type View = { img?: string; video?: string; text?: string };

const url = (p: string) => supabaseBrowser().storage.from("media").getPublicUrl(p).data.publicUrl;
const dl = (p: string) => supabaseBrowser().storage.from("media").getPublicUrl(p, { download: true }).data.publicUrl;
const LOGO = "/brand/logo-cen.jpeg";
const TYPES = ["Publication", "Programme", "Culte", "Séminaire", "Annonce"];
const violet = { background: "#5B21B6", color: "#fff" };
const champ = { background: "#fff", color: "#111", fontSize: 16, border: "1px solid #ddd" };
const quand = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

async function envoyer(file: File, slug: string): Promise<{ path: string; video: boolean }> {
  const video = file.type.startsWith("video/");
  let data: Blob = file;
  if (video) {
    if (file.size > 50 * 1024 * 1024) throw new Error("La vidéo dépasse 50 Mo.");
  } else {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * s);
    c.height = Math.round(bmp.height * s);
    c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
    data = await new Promise<Blob>((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("image"))), "image/jpeg", 0.8));
  }
  const ext = video ? (file.name.split(".").pop() ?? "mp4").toLowerCase() : "jpg";
  const path = `${slug}/page/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const up = await supabaseBrowser().storage.from("media").upload(path, data, { contentType: video ? file.type : "image/jpeg", cacheControl: "31536000" });
  if (up.error) throw up.error;
  return { path, video };
}

export default function PageEglise({ children }: { children: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  const [church, setChurch] = useState<Church | null>(null);
  const [cover, setCover] = useState("");
  const [avatar, setAvatar] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [coms, setComs] = useState<Com[]>([]);
  const [admin, setAdmin] = useState(false);
  const [tab, setTab] = useState("Publications");
  const [view, setView] = useState<View | null>(null);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [type, setType] = useState(TYPES[0]);
  const [story, setStory] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [liked, setLiked] = useState<string[]>([]);

  const load = useCallback(async (id: string) => {
    const sb = supabaseBrowser();
    const [pg, ps] = await Promise.all([
      sb.from("church_pages").select("cover_path,avatar_path").eq("church_id", id).maybeSingle(),
      sb.from("church_posts").select("id,body,images,video_path,category,is_story,like_count,created_at").eq("church_id", id).eq("hidden", false).order("created_at", { ascending: false }).limit(50),
    ]);
    setCover(pg.data?.cover_path ? url(pg.data.cover_path) : "");
    setAvatar(pg.data?.avatar_path ? url(pg.data.avatar_path) : "");
    const list = (ps.data ?? []) as Post[];
    setPosts(list);
    if (list.length) {
      const r = await sb.from("church_post_comments").select("id,post_id,name,body").in("post_id", list.map((p) => p.id)).eq("hidden", false).order("created_at");
      setComs((r.data ?? []) as Com[]);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser();
      setName(localStorage.getItem("cen-prenom") ?? "");
      setLiked(JSON.parse(localStorage.getItem("cen-likes") ?? "[]"));
      const { data } = await sb.from("churches").select("id,slug,name,whatsapp").eq("slug", slug).maybeSingle();
      if (!data) return;
      setChurch(data as Church);
      load(data.id);
      const u = await sb.auth.getSession();
      if (!u.data.session) return;
      const { data: roles } = await sb.from("user_roles").select("role,church_id");
      setAdmin((roles ?? []).some((r: { role: string; church_id: string | null }) =>
        r.role === "super_admin" || r.role === "international" || r.church_id === data.id));
    })();
  }, [slug, load]);

  if (!church) return <>{children}</>;
  const c = church;
  const stories = posts.filter((p) => p.is_story && Date.now() - new Date(p.created_at).getTime() < 86400000);
  const feed = posts.filter((p) => !p.is_story);
  const shown = tab === "Photos" ? feed.filter((p) => p.images.length) : tab === "Vidéos" ? feed.filter((p) => p.video_path) : tab === "Programmes" ? feed.filter((p) => p.category !== "Publication") : feed;
  const wa = (c.whatsapp ?? "").replace(/\D/g, "");

  async function action(f: () => Promise<void>) {
    setBusy(true);
    try {
      await f();
      await load(c.id);
    } catch (e) {
      alert("Impossible : " + ((e as { message?: string }).message ?? "erreur"));
    }
    setBusy(false);
  }

  const photo = (column: "cover_path" | "avatar_path", file?: File) => file && action(async () => {
    const { path } = await envoyer(file, c.slug);
    const { error } = await supabaseBrowser().from("church_pages").upsert({ church_id: c.id, [column]: path }, { onConflict: "church_id" });
    if (error) throw error;
  });

  const inserer = async (row: { body: string | null; images: string[]; video_path: string | null; is_story: boolean; category: string }) => {
    const { error } = await supabaseBrowser().from("church_posts").insert({ church_id: c.id, ...row });
    if (error) throw error;
  };

  const publier = () => action(async () => {
    if (!text.trim() && !files.length) throw new Error("Écris un texte ou choisis un fichier.");
    const images: string[] = [];
    let video_path: string | null = null;
    for (const f of files.slice(0, story ? 1 : 6)) {
      const r = await envoyer(f, c.slug);
      if (r.video) video_path = r.path;
      else images.push(r.path);
    }
    await inserer({ body: text.trim() || null, images, video_path, is_story: story, category: type });
    setText("");
    setFiles([]);
    setStory(false);
  });

  const statut = (file?: File) => file && action(async () => {
    const r = await envoyer(file, c.slug);
    await inserer({ body: null, images: r.video ? [] : [r.path], video_path: r.video ? r.path : null, is_story: true, category: "Publication" });
  });

  const cacher = (table: "church_posts" | "church_post_comments", id: string) => {
    if (!window.confirm("Supprimer ?")) return;
    action(async () => {
      const { error } = await supabaseBrowser().from(table).update({ hidden: true }).eq("id", id);
      if (error) throw error;
    });
  };

  async function aimer(id: string) {
    let device = localStorage.getItem("cen-appareil");
    if (!device) {
      device = crypto.randomUUID();
      localStorage.setItem("cen-appareil", device);
    }
    const { data, error } = await supabaseBrowser().rpc("toggle_post_like", { p_post: id, p_device: device });
    if (error) return;
    setPosts((l) => l.map((p) => (p.id === id ? { ...p, like_count: data as number } : p)));
    const next = liked.includes(id) ? liked.filter((x) => x !== id) : [...liked, id];
    setLiked(next);
    localStorage.setItem("cen-likes", JSON.stringify(next));
  }

  async function partager(id: string) {
    const link = `${location.origin}/eglises/${c.slug}#p-${id}`;
    try {
      if (navigator.share) await navigator.share({ title: c.name, url: link });
      else {
        await navigator.clipboard.writeText(link);
        alert("Lien copié.");
      }
    } cat
