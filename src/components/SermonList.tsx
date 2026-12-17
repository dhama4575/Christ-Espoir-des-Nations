"use client";

import { useMemo, useState } from "react";

export type Sermon = {
  id: string; title: string; category: string; description: string | null;
  preacher: string | null; preached_on: string | null; youtube_video_id: string | null;
  audio_url: string | null; church: string | null;
};

const CATS = [
  "Prédication", "Enseignement biblique", "Conférence", "Témoignage", "Séminaire", "Culte enregistré",
];

export default function SermonList({ sermons }: { sermons: Sermon[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [playing, setPlaying] = useState<string | null>(null);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return sermons.filter(
      (x) =>
        (cat === "all" || x.category === cat) &&
        (!s || [x.title, x.preacher, x.description, x.church].some((v) => (v ?? "").toLowerCase().includes(s)))
    );
  }, [sermons, q, cat]);

  const chip = (active: boolean) =>
    (active ? "btn-gold" : "btn-outline") + " px-4 py-2 text-xs";

  return (
    <div>
      <div className="card space-y-4">
        <input
          value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Rechercher un titre, un prédicateur..."
          className="w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold"
        />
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
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${x.youtube_video_id}?autoplay=1&rel=0`}
                  title={x.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen
                  className="aspect-video w-full"
                />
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
              <p className="mt-1 text-sm text-ivory/70">
                {x.preacher ?? ""}
                {x.preacher && x.preached_on ? " · " : ""}
                {x.preached_on ? new Date(x.preached_on).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : ""}
                {x.church ? " · " + x.church : ""}
              </p>
              {x.description && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{x.description}</p>}
              {x.audio_url && <audio controls preload="none" src={x.audio_url} className="mt-4 w-full" />}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
