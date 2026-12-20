"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Stat = { label: string; value: number };
type Month = { label: string; value: number };

function Bars({ items }: { items: Stat[] | Month[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-3">
      {items.map((i) => (
        <div key={i.label}>
          <div className="flex justify-between text-sm"><span>{i.label}</span><span className="font-semibold text-gold-light">{i.value}</span></div>
          <div className="mt-1 h-3 w-full rounded-full bg-ink-soft">
            <div className="h-3 rounded-full bg-gradient-to-r from-bordeaux to-gold" style={{ width: `${Math.max(2, (i.value / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Page() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [national, setNational] = useState(false);
  const [stats, setStats] = useState<Stat[]>([]);
  const [months, setMonths] = useState<Month[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        setSignedIn(true);
        const { data: roles } = await sb.from("user_roles").select("role,church_id");
        const rs = (roles ?? []) as { role: string; church_id: string | null }[];
        const nat = rs.some((r) => r.role === "super_admin" || r.role === "international");
        const ids = rs.filter((r) => (r.role === "church_admin" || r.role === "pastor") && r.church_id).map((r) => r.church_id as string);
        const secretary = rs.some((r) => r.role === "secretary");
        if (!nat && ids.length === 0 && !secretary) return;
        setAllowed(true);
        setNational(nat);
        const now = new Date().toISOString();
        const head = { count: "exact" as const, head: true };

        const ev = sb.from("events").select("id", head).gte("starts_at", now);
        const mt = sb.from("online_meetings").select("id", head).gte("starts_at", now);
        const sm = sb.from("sermons").select("id", head);
        const ms = sb.from("contact_messages").select("id", head).eq("handled", false);

        if (nat) {
          const [ch, an, pr, fi, e, m, s, tr, c] = await Promise.all([
            sb.from("churches").select("id", head).in("status", ["mother", "local"]),
            sb.from("churches").select("id", head).eq("status", "annex"),
            sb.from("profiles").select("id", head),
            sb.from("user_roles").select("user_id", head).eq("role", "member"),
            ev, mt, sm,
            sb.from("tracks").select("id", head).eq("is_published", true),
            ms,
          ]);
          setStats([
            { label: "Églises", value: ch.count ?? 0 },
            { label: "Annexes", value: an.count ?? 0 },
            { label: "Comptes", value: pr.count ?? 0 },
            { label: "Fidèles inscrits", value: fi.count ?? 0 },
            { label: "Événements à venir", value: e.count ?? 0 },
            { label: "Cultes et réunions programmés", value: m.count ?? 0 },
            { label: "Prédications publiées", value: s.count ?? 0 },
            { label: "Morceaux publiés", value: tr.count ?? 0 },
            { label: "Messages à traiter", value: c.count ?? 0 },
          ]);
          const from = new Date();
          from.setMonth(from.getMonth() - 5, 1);
          from.setHours(0, 0, 0, 0);
          const { data: logs } = await sb.from("audit_log").select("at").gte("at", from.toISOString()).limit(5000);
          const buckets: Month[] = [];
          for (let i = 0; i < 6; i++) {
            const d = new Date(from);
            d.setMonth(from.getMonth() + i);
            buckets.push({ label: d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }), value: 0 });
          }
          for (const l of (logs ?? []) as { at: string }[]) {
            const d = new Date(l.at);
            const idx = (d.getFullYear() - from.getFullYear()) * 12 + d.getMonth() - from.getMonth();
            if (idx >= 0 && idx < 6) buckets[idx].value++;
          }
          setMonths(buckets);
        } else {
          const scope = ids;
          const [e, m, s, c] = await Promise.all([
            scope.length ? ev.in("church_id", scope) : ev,
            scope.length ? mt.in("church_id", scope) : mt,
            scope.length ? sm.in("church_id", scope) : sm,
            scope.length ? ms.in("church_id", scope) : ms,
          ]);
          setStats([
            { label: "Vos églises", value: ids.length },
            { label: "Événements à venir", value: e.count ?? 0 },
            { label: "Cultes et réunions programmés", value: m.count ?? 0 },
            { label: "Prédications publiées", value: s.count ?? 0 },
            { label: "Messages à traiter", value: c.count ?? 0 },
          ]);
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  return (
    <main className="mx-auto max-w-4xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Tableau de bord</h1>
      <p className="mb-8 text-ivory/70">Chacun ne voit que les statistiques autorisées pour son rôle.</p>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !signedIn && <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>}
      {ready && signedIn && !allowed && <p className="placeholder-note">Ce tableau de bord est réservé aux responsables.</p>}

      {ready && signedIn && allowed && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label} className="card text-center">
                <p className="font-display text-4xl text-gold-light">{s.value}</p>
                <p className="mt-1 text-sm text-ivory/70">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="card">
            <h2 className="mb-5 text-2xl text-gold-light">En un coup d'œil</h2>
            <Bars items={stats} />
          </div>
          {national && (
            <div className="card">
              <h2 className="mb-2 text-2xl text-gold-light">Activité des 6 derniers mois</h2>
              <p className="mb-5 text-sm text-ivory/70">Nombre de modifications faites sur la plateforme chaque mois.</p>
              <Bars items={months} />
            </div>
          )}
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
