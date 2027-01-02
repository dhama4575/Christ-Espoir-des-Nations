"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

export type Sermon = {
  id: string; title: string; category: string; description: string | null;
  preacher: string | null; preached_on: string | null; youtube_video_id: string | null;
  audio_url: string | null; church: string | null;
};

const field = "w-full rounded-2xl border border-gold/30 bg-white px-4 py-3 text-base text-ivory outline-none focus:border-gold";
const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const mois = (d: string) => new Date(d + "-01").toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
const uniques = (l: string[]) => Array.from(new Set(l)).filter(Boolean).sort();

export default function SermonList({ sermons }: { sermons: Sermon[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [preacher, setPreacher] = useState("all");
  const [month, setMonth] = useState("all");
  const [theme, setTheme] = useState("all");
  const [themes, setThemes] = useState<Record<string, string>>({});
  const [admin, setAdmin] = useState(false);
  const [msg, setMsg] = useState("");
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser();
      const { data } = await sb.from("sermons").select("id,theme");
      setThemes(Object.fromEntries(((data ?? []) as { id: string; theme: string | null }[]).map((x) => [x.id, x.theme ?? ""])));
      const { data: roles } = await sb.from("user_roles").select("role");
      setAdmin(Boolean(roles?.some((r: { role: string }) => r.role === "super_admin" || r.role === "international")));
    })();
  }, []);

  async function saveTheme(id: string, value: string) {
    const v = value.trim();
    if (v === (themes[id] ?? "")) return;
    const { data, error } = await supabaseBrowser().from("sermons").update({ theme: v || null }).eq("id", id).select("id");
    if (error || !data?.length) return setMsg("Enregistrement du thème refusé.");
    setThemes((t) => ({ ...t, [id]: v }));
    setMsg("Thème enregistré.");
  }

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return sermons.filter(
      (x) =>
        (cat === "all" || x.category === cat) &&
        (preacher === "all" || x.preacher === preacher) &&
        (theme === "all" || themes[x.id] === theme) &&
        (month === "all" || x.preached_on?.startsWith(month)) &&
        (!s || [x.title, x.preacher, x.description, x.church, themes[x.id]].some((v) => (v ?? "").toLowerCase().includes(s)))
    );
  }, [sermons, themes, q, cat, preacher, theme, month]);

  const menu = (value: string, set: (v: string) => void, label: string, options: string[], show: (v: string) => string = (v) => v) => (
    <select value={value} onChange={(e) => set(e.target.value)} className={field} aria-label={label}>
      <option value="all">{label}</option>
      {options.map((o) => <option key={o} value={o}>{show(o)}</option>)}
    </select>
  );

  return (
    <div>
      <div className="card space-y-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Rechercher un titre, un thème..." className={field} />
        <div className="grid grid-cols-2 gap-2">
          {menu(preacher, setPreacher, "Prédicateur", uniques(sermons.map((x) => x.preacher ?? "")))}
          {menu(theme, setTheme, "Thème", uniques(Object.values(themes)))}
          {menu(month, setMonth, "Date", uniques(sermons.map((x) => x.preached_on?.slice(0, 7) ?? "")).reverse(), mois)}
          {menu(cat, setCat, "Catégorie", uniques(sermons.map((x) => x.category)))}
        </div>
      </div>
      {msg && <p className="mt-3 text-sm">{msg}</p>}

      {list.length === 0 && (
        <p className="placeholder-note mt-8">
          {sermons.length === 0 ? "Aucune prédication publiée pour le moment." : "Aucun résultat pour cette recherche."}
        </p>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {list.map((x) => (
          <article key={x.id} className="card overflow-hidden p-0">
            {x.youtube_video_id ? (
              playing === x.id ? (
                <iframe src={`https://www.youtube-nocookie.com/embed/${x.youtube_video_id}?autoplay=1&rel=0`}
                  title={x.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="aspect-video w-full" />
              ) : (
                <button type="button" onClick={() => setPlaying(x.id)} aria-label={"Regarder : " + x.title} className="relative block w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://i.ytimg.com/vi/${x.youtube_video_id}/hqdefault.jpg`} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-bordeaux-dark/30">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-xl text-bordeaux">▶</span>
                  </span>
                </button>
              )
            ) : (
              <div className="flex aspect-video w-full items-center justify-center bg-gradient-to-br from-[#6D28D9] to-[#1e0b45] text-[#F0D77A]">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden><path d="M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H4zM17 14h3v6h-3z" /></svg>
              </div>
            )}
            <div className="p-5">
              <p className="eyebrow">{[x.category, themes[x.id]].filter(Boolean).join(" · ")}</p>
              <h2 className="mt-2 text-xl text-gold-light">{x.title}</h2>
              <p className="mt-1 text-sm text-ivory/70">{[x.preacher, x.preached_on ? jour(x.preached_on) : null, x.church].filter(Boolean).join(" · ")}</p>
              {x.description && <p className="mt-3 line-clamp-3 text-sm leading-relaxed">{x.description}</p>}
              {x.audio_url && <audio controls preload="none" src={x.audio_url} className="mt-4 w-full" />}
              <Link href={`/predications/${x.id}`} className="btn-outline mt-4 px-4 py-2 text-xs">Voir et partager</Link>
              {admin && themes[x.id] !== undefined && (
                <label className="mt-4 block text-xs">Thème (puis touchez ailleurs pour enregistrer)
                  <input key={themes[x.id]} defaultValue={themes[x.id]} maxLength={80} onBlur={(e) => saveTheme(x.id, e.target.value)} className={field} />
                </label>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
