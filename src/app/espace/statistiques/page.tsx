"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Track = { id: string; title: string; artist: string | null; featured: boolean };
const PERIODS = [{ d: 7, l: "7 jours" }, { d: 30, l: "30 jours" }, { d: 365, l: "1 an" }];

export default function Page() {
  const [days, setDays] = useState(30);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [plays, setPlays] = useState<Record<string, number>>({});
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const { data: roles } = await sb.from("user_roles").select("role");
    const ok = Boolean(roles?.some((r: { role: string }) => r.role === "super_admin" || r.role === "international"));
    setAdmin(ok);
    if (!ok) return;
    const [t, s] = await Promise.all([
      sb.from("tracks").select("id,title,artist,featured").eq("is_published", true),
      sb.rpc("track_stats", { p_days: days }),
    ]);
    setTracks((t.data ?? []) as Track[]);
    setPlays(Object.fromEntries(((s.data ?? []) as { track_id: string; plays: number }[]).map((x) => [x.track_id, Number(x.plays)])));
  }, [days]);

  useEffect(() => { load(); }, [load]);

  async function feature(t: Track) {
    const { data, error } = await supabaseBrowser().from("tracks").update({ featured: !t.featured }).eq("id", t.id).select("id");
    if (error || !data?.length) return setMsg("Modification refusée.");
    setMsg("");
    load();
  }

  const sorted = [...tracks].sort((a, b) => (plays[b.id] ?? 0) - (plays[a.id] ?? 0));
  const total = tracks.reduce((n, t) => n + (plays[t.id] ?? 0), 0);
  const artists = new Map<string, number>();
  for (const t of tracks) artists.set(t.artist ?? "CEN MUSIC", (artists.get(t.artist ?? "CEN MUSIC") ?? 0) + (plays[t.id] ?? 0));

  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="mb-5 text-3xl text-gold-light">Écoutes et mises en avant</h1>
      {admin === null && <p>Chargement...</p>}
      {admin === false && <p className="placeholder-note">Page réservée au super administrateur et à la direction internationale.</p>}
      {admin && (
        <>
          <div className="mb-4 flex gap-2">
            {PERIODS.map((p) => (
              <button key={p.d} type="button" onClick={() => setDays(p.d)} className={(days === p.d ? "btn-gold" : "btn-outline") + " px-4 py-2 text-xs"}>{p.l}</button>
            ))}
          </div>
          <p className="card text-lg font-bold">{total} écoute{total > 1 ? "s" : ""}</p>
          {msg && <p className="mt-3 text-sm">{msg}</p>}
          <h2 className="mb-3 mt-6 text-xl">Titres les plus écoutés</h2>
          <div className="space-y-3">
            {sorted.map((t) => (
              <article key={t.id} className="card flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-bold">{t.title}</p>
                  <p className="text-xs">{t.artist ?? "CEN MUSIC"} · {plays[t.id] ?? 0} écoute(s)</p>
                </div>
                <button type="button" onClick={() => feature(t)} className={(t.featured ? "btn-gold" : "btn-outline") + " shrink-0 px-4 py-2 text-xs"}>{t.featured ? "★ En avant" : "Mettre en avant"}</button>
              </article>
            ))}
          </div>
          <h2 className="mb-3 mt-6 text-xl">Artistes les plus écoutés</h2>
          <ol className="card space-y-2">
            {Array.from(artists).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([n, v]) => <li key={n}>{n} · {v}</li>)}
          </ol>
        </>
      )}
      <Link href="/espace" className="btn-outline mt-6">Retour à mon espace</Link>
    </main>
  );
}
