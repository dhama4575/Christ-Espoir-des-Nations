"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Row = {
  id: number; actor_id: string | null; action: string; table_name: string | null;
  church_id: string | null; details: { titre?: string | null; email?: string; role?: string } | null; at: string;
};

const TABLES: Record<string, string> = {
  announcements: "Annonce", churches: "Église", church_pastors: "Pasteur", events: "Programme",
  church_media: "Photo ou vidéo", online_meetings: "Culte en ligne", sermons: "Prédication",
  tracks: "Morceau de musique", albums: "Album", playlists: "Playlist", site_settings: "Secrétariat",
  user_roles: "Compte", profiles: "Compte",
};
const ACTIONS: Record<string, string> = {
  INSERT: "Ajout", UPDATE: "Modification", DELETE: "Suppression",
  CREATE_USER: "Création de compte", ACTIVATE_USER: "Compte réactivé", DEACTIVATE_USER: "Compte désactivé",
};

export default function Page() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [churches, setChurches] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(50);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (lim: number, f: string) => {
    setLoading(true);
    const sb = supabaseBrowser();
    let q = sb.from("audit_log").select("id,actor_id,action,table_name,church_id,details,at").order("at", { ascending: false }).limit(lim);
    if (f !== "all") q = q.eq("table_name", f);
    const { data } = await q;
    const list = (data ?? []) as Row[];
    setRows(list);
    const ids = [...new Set(list.map((r) => r.actor_id).filter((x): x is string => Boolean(x)))];
    if (ids.length > 0) {
      const { data: ps } = await sb.from("profiles").select("id,first_name,last_name").in("id", ids);
      const map: Record<string, string> = {};
      for (const p of (ps ?? []) as { id: string; first_name: string | null; last_name: string | null }[]) {
        map[p.id] = [p.first_name, p.last_name].filter(Boolean).join(" ") || "Compte sans nom";
      }
      setNames(map);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        setSignedIn(true);
        const { data: roles } = await sb.from("user_roles").select("role");
        const ok = (roles ?? []).some((r: { role: string }) => r.role === "super_admin" || r.role === "international");
        setAllowed(ok);
        if (ok) {
          const { data: cs } = await sb.from("churches").select("id,name");
          const m: Record<string, string> = {};
          for (const c of (cs ?? []) as { id: string; name: string }[]) m[c.id] = c.name;
          setChurches(m);
          await load(50, "all");
        }
      } finally {
        setReady(true);
      }
    })();
  }, [load]);

  const field = "w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <main className="mx-auto max-w-4xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Historique des modifications</h1>
      <p className="mb-8 text-ivory/70">Qui a fait quelle modification, et quand.</p>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !signedIn && <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>}
      {ready && signedIn && !allowed && <p className="placeholder-note">Cette page est réservée à la direction nationale.</p>}

      {ready && signedIn && allowed && (
        <div className="space-y-6">
          <select value={filter} onChange={(e) => { setFilter(e.target.value); setLimit(50); void load(50, e.target.value); }} className={field} aria-label="Type de contenu">
            <option value="all">Tout</option>
            {Object.entries(TABLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>

          {rows.length === 0 && !loading && <p className="placeholder-note">Aucune modification enregistrée pour le moment.</p>}
          <div className="space-y-3">
            {rows.map((r) => (
              <div key={r.id} className="card">
                <p className="eyebrow">{ACTIONS[r.action] ?? r.action} · {TABLES[r.table_name ?? ""] ?? r.table_name}</p>
                <p className="mt-1 text-lg">
                  {r.details?.titre ?? (r.details?.email ? r.details.email + (r.details.role ? " (" + r.details.role + ")" : "") : "—")}
                </p>
                <p className="mt-1 text-sm text-ivory/70">
                  {new Date(r.at).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                  {" · par "}{r.actor_id ? names[r.actor_id] ?? "un compte" : "le système"}
                  {r.church_id && churches[r.church_id] ? " · " + churches[r.church_id] : ""}
                </p>
              </div>
            ))}
          </div>
          {rows.length >= limit && (
            <button disabled={loading} onClick={() => { const n = limit + 50; setLimit(n); void load(n, filter); }} className="btn-outline disabled:opacity-60">
              {loading ? "Chargement..." : "Voir plus"}
            </button>
          )}
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
