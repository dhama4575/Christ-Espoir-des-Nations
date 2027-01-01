"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export type Sermon = {
  id: string; title: string; category: string; description: string | null;
  preacher: string | null; preached_on: string | null; youtube_video_id: string | null;
  audio_url: string | null; church: string | null;
};

const CATS = [
  "Prédication", "Enseignement biblique", "Conférence", "Témoignage", "Séminaire", "Culte enregistré",
];
const field = "w-full rounded-2xl border border-gold/30 bg-white px-4 py-3 text-base text-ivory outline-none focus:border-gold";
const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export default function SermonList({ sermons }: { sermons: Sermon[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [preacher, setPreacher] = useState("all");
  const [year, setYear] = useState("all");
  const [playing, setPlaying] = useState<string | null>(null);

  const preachers = useMemo(() => Array.from(new Set(sermons.map((x) => x.preacher ?? ""))).filter(Boolean).sort(), [sermons]);
  const years = useMemo(() => Array.from(new Set(sermons.map((x) => x.preached_on?.slice(0, 4) ?? ""))).filter(Boolean).sort().reverse(), [sermons]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return sermons.filter(
      (x) =>
        (cat === "all" || x.category === cat) &&
        (preacher === "all" || x.preacher === preacher) &&
        (year === "all" || x.preached_on?.startsWith(year)) &&
        (!s || [x.title, x.preacher, x.description, x.church].some((v) => (v ?? "").toLowerCase().includes(s)))
    );
  }, [sermons, q, cat, preacher, year]);

  const chip = (active: boolean) => (active ? "btn-gold" : "btn-outline") + " px-4 py-2 text-xs";

  return (
    <div>
      <div className="card space-y-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Rechercher un titre, un thème..." className={field} />
        <div className="grid grid-cols-2 gap-2">
          <select value={preacher} onChange={(e) => setPreacher(e.target.value)} className={field} aria-label="Prédicateur">
            <option value="all">Prédicateur</option>
            {preachers.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={year} onChange={(e) => setYear(e.target.value)} className={field} aria-label="Année">
            <option value="all">Année</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setCat("all")} className={chip(cat === "all")}>Tout</button>
          {CATS.map((c) => (
            <button key={c} type="button" onClick={() => setCat(c)} className={chip(cat === c)}>{c}</button>
          ))}
        </div>
      </div>

      {list.length === 0 && (
        <p className="placeholder-note mt-8">
          {sermons.length === 0 ? "Aucune prédication publiée pour le moment." : "Aucun résultat pour cette recherche."}
        </p>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {list.map((x) => (
          <article key={x.id} className="card overflow-hidden p-0">
            {x.youtube_video_id && (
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
            )}
            <div className="p-5">
              <p className="eyebrow">{x.category}</p>
              <h2 className="mt-2 text-xl text-gold-light">{x.title}</h2>
              <p className="mt-1 text-sm text-ivory/70">{[x.preacher, x.preached_on ? jour(x.preached_on) : null, x.church].filter(Boolean).join(" · ")}</p>
              {x.description && <p className="mt-3 line-clamp-3 text-sm leading-relaxed">{x.description}</p>}
              {x.audio_url && <audio controls preload="none" src={x.audio_url} className="mt-4 w-full" />}
              <Link href={`/predications/${x.id}`} className="btn-outline mt-4 px-4 py-2 text-xs">Voir et partager</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
