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
    } catch {
      /* partage annulé */
    }
  }

  const commenter = (id: string) => {
    const body = (drafts[id] ?? "").trim();
    if (!name.trim() || !body) return alert("Écris ton prénom et ton commentaire.");
    action(async () => {
      const { error } = await supabaseBrowser().from("church_post_comments").insert({ post_id: id, name: name.trim(), body });
      if (error) throw error;
      localStorage.setItem("cen-prenom", name.trim());
      setDrafts((d) => ({ ...d, [id]: "" }));
    });
  };

  const choisir = (label: string, column: "cover_path" | "avatar_path") => (
    <label className="rounded-full px-3 py-2 text-xs font-semibold shadow" style={{ background: "#fff", color: "#3b0f8c" }}>
      📷 {label}
      <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => photo(column, e.target.files?.[0])} />
    </label>
  );

  return (
    <div>
      <style>{`.infos main > section:first-child{display:none}`}</style>
      <div className="mx-auto max-w-2xl">
        <div className="relative h-48 md:h-72" style={{ background: cover ? `url(${cover}) center/cover` : "linear-gradient(135deg,#6d28d9,#17062f)" }}>
          {admin && <div className="absolute right-3 top-3">{choisir("Couverture", "cover_path")}</div>}
        </div>

        {(admin || stories.length > 0) && (
          <div className="flex gap-3 overflow-x-auto px-4 py-3" style={{ background: "#fff", borderBottom: "1px solid #eee" }}>
            {admin && (
              <label className="flex h-28 w-20 shrink-0 flex-col items-center justify-center rounded-2xl text-center text-xs font-semibold" style={violet}>
                <span className="text-3xl">+</span>{busy ? "Envoi..." : "Statut"}
                <input type="file" accept="image/*,video/*" hidden disabled={busy} onChange={(e) => statut(e.target.files?.[0])} />
              </label>
            )}
            {stories.map((s) => (
              <button key={s.id} type="button" onClick={() => setView({ img: s.images[0], video: s.video_path ?? undefined, text: s.body ?? "" })}
                className="h-28 w-20 shrink-0 overflow-hidden rounded-2xl p-2 text-xs text-white"
                style={{ border: "3px solid #2563eb", background: s.images[0] ? `url(${url(s.images[0])}) center/cover` : "#1e3a8a" }}>
                {s.images[0] ? "" : s.video_path ? "▶" : s.body}
              </button>
            ))}
          </div>
        )}

        <div className="px-4 pt-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={avatar || LOGO} alt={c.name} className="h-24 w-24 shrink-0 object-cover" style={{ borderRadius: "50%", border: "4px solid #fff", boxShadow: "0 4px 14px rgba(0,0,0,.2)" }} />
            <div>
              <h1 className="text-xl text-gold-light">{c.name}</h1>
              <p className="text-sm text-ivory/60">{feed.length} publication{feed.length > 1 ? "s" : ""}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {admin && choisir("Photo de profil", "avatar_path")}
            {wa && <a href={`https://wa.me/${wa}`} className="rounded-full px-5 py-2 text-sm font-semibold" style={violet}>WhatsApp</a>}
          </div>
          <div className="mt-4 flex gap-5 overflow-x-auto border-b border-gold/30">
            {["Publications", "Photos", "Vidéos", "Programmes", "À propos"].map((v) => (
              <button key={v} type="button" onClick={() => setTab(v)} className="shrink-0 pb-3 text-sm font-semibold" style={{ borderBottom: tab === v ? "3px solid #2563eb" : "3px solid transparent" }}>{v}</button>
            ))}
          </div>
        </div>

        {tab !== "À propos" && (
          <div className="space-y-5 px-4 py-5">
            {admin && (
              <div className="card space-y-3 p-4">
                <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Quoi de neuf à l'église ?" rows={3} className="w-full rounded-xl p-3" style={champ} />
                <select value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded-xl p-3" style={champ}>
                  {TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
                <input type="file" accept="image/*,video/*" multiple onChange={(e) => setFiles([...(e.target.files ?? [])])} className="w-full text-sm" />
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={story} onChange={(e) => setStory(e.target.checked)} /> Publier en statut (24 h)</label>
                <button type="button" onClick={publier} disabled={busy} className="w-full rounded-full py-3 font-semibold" style={violet}>{busy ? "Patientez..." : "Publier"}</button>
              </div>
            )}

            {shown.length === 0 && <p className="placeholder-note">Aucune publication pour le moment.</p>}
            {shown.map((p) => (
              <article key={p.id} id={`p-${p.id}`} className="card space-y-3 p-4">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={avatar || LOGO} alt="" className="h-11 w-11 object-cover" style={{ borderRadius: "50%" }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{c.name}</p>
                    <p className="text-xs text-ivory/60">{quand(p.created_at)}{p.category !== "Publication" ? " · " + p.category : ""}</p>
                  </div>
                  {admin && <button type="button" onClick={() => cacher("church_posts", p.id)} aria-label="Supprimer">🗑️</button>}
                </div>
                {p.body && <p className="whitespace-pre-line">{p.body}</p>}
                {p.video_path && <video src={url(p.video_path) + "#t=0.1"} controls playsInline preload="metadata" className="w-full rounded-xl" style={{ background: "#000" }} />}
                {p.images.length > 0 && (
                  <div className={"grid gap-1 " + (p.images.length > 1 ? "grid-cols-2" : "")}>
                    {p.images.map((i) => (
                      <button key={i} type="button" onClick={() => setView({ img: i })}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url(i)} alt="" loading="lazy" decoding="async" className={"w-full object-cover " + (p.images.length > 1 ? "aspect-square" : "")} />
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex border-y border-gold/20 text-sm font-semibold">
                  <button type="button" onClick={() => aimer(p.id)} className="flex-1 py-2">{liked.includes(p.id) ? "💙" : "🤍"} J&apos;aime {p.like_count}</button>
                  <button type="button" onClick={() => partager(p.id)} className="flex-1 py-2">↗ Partager</button>
                  {(p.video_path || p.images[0]) && <a href={dl(p.video_path ?? p.images[0])} className="flex-1 py-2 text-center">⬇ Télécharger</a>}
                </div>
                {coms.filter((m) => m.post_id === p.id).map((m) => (
                  <div key={m.id} className="rounded-2xl px-3 py-2 text-sm" style={{ background: "#f1eef8" }}>
                    <span className="font-semibold">{m.name}</span>
                    {admin && <button type="button" className="float-right text-xs underline" onClick={() => cacher("church_post_comments", m.id)}>Supprimer</button>}
                    <p>{m.body}</p>
                  </div>
                ))}
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Ton prénom" className="w-full rounded-full px-4 py-2" style={champ} />
                <div className="flex gap-2">
                  <input value={drafts[p.id] ?? ""} onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: e.target.value }))} maxLength={500} placeholder="Écrire un commentaire" className="min-w-0 flex-1 rounded-full px-4 py-2" style={champ} />
                  <button type="button" disabled={busy} onClick={() => commenter(p.id)} className="rounded-full px-4" style={violet} aria-label="Envoyer">➤</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <div className="infos" style={{ display: tab === "À propos" ? "block" : "none" }}>{children}</div>

      {view && (
        <div className="fixed inset-0 flex flex-col items-center justify-center gap-4 p-4 text-white" style={{ zIndex: 9999, background: "#000" }} onClick={() => setView(null)}>
          <button type="button" className="self-start rounded-full px-4 py-2" style={{ background: "rgba(255,255,255,.18)" }}>‹ Retour</button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {view.img && <img src={url(view.img)} alt="" data-zoom className="min-h-0 max-w-full flex-1 object-contain" />}
          {view.video && <video src={url(view.video)} controls autoPlay playsInline className="min-h-0 max-w-full flex-1" onClick={(e) => e.stopPropagation()} />}
          {view.text && <p>{view.text}</p>}
          {(view.img || view.video) && <a href={dl(view.video ?? view.img ?? "")} onClick={(e) => e.stopPropagation()} className="rounded-full px-5 py-2" style={violet}>⬇ Télécharger</a>}
        </div>
      )}
    </div>
  );
}
