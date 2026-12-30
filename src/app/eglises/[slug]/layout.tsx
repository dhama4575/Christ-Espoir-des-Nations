"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";

type Church = { id: string; slug: string; name: string; whatsapp: string | null };
type Post = { id: string; body: string | null; images: string[]; is_story: boolean; like_count: number; created_at: string };
type Com = { id: string; post_id: string; name: string; body: string };

const url = (p: string) => supabaseBrowser().storage.from("media").getPublicUrl(p).data.publicUrl;
const LOGO = "/brand/logo-cen.jpeg";
const violet = { background: "#5B21B6", color: "#fff" };
const champ = { background: "#fff", color: "#111", fontSize: 16, border: "1px solid #ddd" };
const quand = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

async function envoyer(file: File, slug: string): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("image"))), "image/jpeg", 0.82));
  const path = `${slug}/page/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const up = await supabaseBrowser().storage.from("media").upload(path, blob, { contentType: "image/jpeg" });
  if (up.error) throw up.error;
  return path;
}

export default function PageEglise({ children }: { children: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  const [church, setChurch] = useState<Church | null>(null);
  const [cover, setCover] = useState("");
  const [avatar, setAvatar] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [coms, setComs] = useState<Com[]>([]);
  const [admin, setAdmin] = useState(false);
  const [tab, setTab] = useState<"pub" | "infos">("pub");
  const [view, setView] = useState<{ img?: string; text?: string } | null>(null);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [story, setStory] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [liked, setLiked] = useState<string[]>([]);

  const load = useCallback(async (id: string) => {
    const sb = supabaseBrowser();
    const [pg, ps] = await Promise.all([
      sb.from("church_pages").select("cover_path,avatar_path").eq("church_id", id).maybeSingle(),
      sb.from("church_posts").select("id,body,images,is_story,like_count,created_at").eq("church_id", id).eq("hidden", false).order("created_at", { ascending: false }).limit(50),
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
      await load(data.id);
      const u = await sb.auth.getUser();
      if (!u.data.user) return;
      const { data: roles } = await sb.from("user_roles").select("role,church_id");
      setAdmin((roles ?? []).some((r: { role: string; church_id: string | null }) =>
        r.role === "super_admin" || r.role === "international" || r.church_id === data.id));
    })();
  }, [slug, load]);

  if (!church) return <>{children}</>;
  const c = church;
  const stories = posts.filter((p) => p.is_story && Date.now() - new Date(p.created_at).getTime() < 86400000);
  const feed = posts.filter((p) => !p.is_story);
  const wa = (c.whatsapp ?? "").replace(/\D/g, "");

  async function action(f: () => Promise<void>) {
    setBusy(true);
    try {
      await f();
      await load(c.id);
    } catch (e) {
      alert("Impossible : " + (e instanceof Error ? e.message : (e as { message?: string }).message ?? "erreur"));
    }
    setBusy(false);
  }

  const photo = (column: "cover_path" | "avatar_path", file?: File) => file && action(async () => {
    const path = await envoyer(file, c.slug);
    const { error } = await supabaseBrowser().from("church_pages").upsert({ church_id: c.id, [column]: path }, { onConflict: "church_id" });
    if (error) throw error;
  });

  const publier = () => action(async () => {
    if (!text.trim() && !files.length) throw new Error("Écris un texte ou choisis une photo.");
    const images: string[] = [];
    for (const f of files.slice(0, story ? 1 : 6)) images.push(await envoyer(f, c.slug));
    const { error } = await supabaseBrowser().from("church_posts").insert({ church_id: c.id, body: text.trim() || null, images, is_story: story });
    if (error) throw error;
    setText("");
    setFiles([]);
    setStory(false);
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
          {admin && <div className="absolute bottom-3 right-3">{choisir("Couverture", "cover_path")}</div>}
        </div>
        <div className="px-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={avatar || LOGO} alt={c.name} className="relative -mt-14 h-28 w-28 object-cover" style={{ borderRadius: "50%", border: "4px solid #fff", background: "#fff" }} />
          {admin && <div className="mt-2">{choisir("Photo de profil", "avatar_path")}</div>}
          <h1 className="mt-3 text-3xl text-gold-light">{c.name}</h1>
          <p className="text-sm text-ivory/60">Christ Espoir des Nations · {feed.length} publication{feed.length > 1 ? "s" : ""}</p>
          {wa && <a href={`https://wa.me/${wa}`} className="mt-3 inline-block rounded-full px-5 py-2 text-sm font-semibold" style={violet}>WhatsApp</a>}
          <div className="mt-4 flex gap-6 border-b border-gold/30">
            {([["pub", "Publications"], ["infos", "À propos"]] as const).map(([k, v]) => (
              <button key={k} type="button" onClick={() => setTab(k)} className="pb-3 text-sm font-semibold" style={{ borderBottom: tab === k ? "3px solid #5B21B6" : "3px solid transparent" }}>{v}</button>
            ))}
          </div>
        </div>

        {tab === "pub" && (
          <div className="space-y-5 px-4 py-5">
            {stories.length > 0 && (
              <div className="flex gap-3 overflow-x-auto">
                {stories.map((s) => (
                  <button key={s.id} type="button" onClick={() => setView({ img: s.images[0] ? url(s.images[0]) : undefined, text: s.body ?? "" })}
                    className="h-40 w-24 shrink-0 overflow-hidden rounded-2xl p-2 text-left text-xs text-white"
                    style={{ border: "3px solid #C9A227", background: s.images[0] ? `url(${url(s.images[0])}) center/cover` : "#5B21B6" }}>
                    {s.images[0] ? "" : s.body}
                  </button>
                ))}
              </div>
            )}

            {admin && (
              <div className="card space-y-3 p-4">
                <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Quoi de neuf à l'église ?" rows={3} className="w-full rounded-xl p-3" style={champ} />
                <input type="file" accept="image/*" multiple onChange={(e) => setFiles([...(e.target.files ?? [])])} className="w-full text-sm" />
                {files.length > 0 && <p className="text-xs">{files.length} photo(s) choisie(s)</p>}
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={story} onChange={(e) => setStory(e.target.checked)} /> Publier en story (24 h)</label>
                <button type="button" onClick={publier} disabled={busy} className="w-full rounded-full py-3 font-semibold" style={violet}>{busy ? "Patientez..." : "Publier"}</button>
              </div>
            )}

            {feed.length === 0 && <p className="placeholder-note">Aucune publication pour le moment.</p>}
            {feed.map((p) => (
              <article key={p.id} className="card space-y-3 p-4">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={avatar || LOGO} alt="" className="h-11 w-11 object-cover" style={{ borderRadius: "50%" }} />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{c.name}</p>
                    <p className="text-xs text-ivory/60">{quand(p.created_at)}</p>
                  </div>
                  {admin && <button type="button" onClick={() => cacher("church_posts", p.id)} aria-label="Supprimer">🗑️</button>}
                </div>
                {p.body && <p className="whitespace-pre-line">{p.body}</p>}
                {p.images.length > 0 && (
                  <div className={"grid gap-1 " + (p.images.length > 1 ? "grid-cols-2" : "")}>
                    {p.images.map((i) => (
                      <button key={i} type="button" onClick={() => setView({ img: url(i) })}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url(i)} alt="" loading="lazy" className={"w-full object-cover " + (p.images.length > 1 ? "aspect-square" : "")} />
                      </button>
                    ))}
                  </div>
                )}
                <button type="button" onClick={() => aimer(p.id)} className="w-full border-y border-gold/20 py-2 text-sm font-semibold" style={{ color: liked.includes(p.id) ? "#5B21B6" : undefined }}>
                  {liked.includes(p.id) ? "💜" : "🤍"} J&apos;aime · {p.like_count}
                </button>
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

      <div className="infos" style={{ display: tab === "infos" ? "block" : "none" }}>{children}</div>

      {view && (
        <button type="button" onClick={() => setView(null)} aria-label="Fermer" className="fixed inset-0 flex flex-col items-center justify-center gap-4 p-4 text-white" style={{ zIndex: 9999, background: "#000" }}>
          <span className="self-end text-2xl">✕</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {view.img && <img src={view.img} alt="" className="min-h-0 max-w-full flex-1 object-contain" />}
          {view.text && <span className="text-lg">{view.text}</span>}
        </button>
      )}
    </div>
  );
}
