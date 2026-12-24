"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Entry = {
  user_id: string; display_name: string | null; contact: string | null; consent_at: string;
  churches: { name: string } | { name: string }[] | null;
};

export default function Page() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [items, setItems] = useState<Entry[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        setSignedIn(true);
        const { data: roles } = await sb.from("user_roles").select("role");
        const ok = (roles ?? []).some((r: { role: string }) => ["super_admin", "international", "church_admin", "pastor"].includes(r.role));
        setAllowed(ok);
        if (ok) {
          const { data: rows } = await sb.from("directory_entries")
            .select("user_id,display_name,contact,consent_at,churches(name)")
            .order("consent_at", { ascending: false }).limit(500);
          setItems((rows ?? []) as unknown as Entry[]);
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((x) => !s || (x.display_name ?? "").toLowerCase().includes(s));
  }, [items, q]);

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Annuaire des fidèles</h1>
      <p className="mb-8 text-ivory/70">Seuls les fidèles qui ont donné leur accord apparaissent ici. Ces informations ne doivent jamais être partagées en dehors du ministère.</p>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !signedIn && <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>}
      {ready && signedIn && !allowed && <p className="placeholder-note">Cette page est réservée aux responsables.</p>}

      {ready && signedIn && allowed && (
        <div className="space-y-5">
          <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Rechercher un nom..."
            className="w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold" />
          <p className="text-sm text-ivory/70">{list.length} fidèle(s)</p>
          {list.length === 0 && <p className="placeholder-note">Aucun fidèle inscrit dans l'annuaire pour le moment.</p>}
          {list.map((x) => {
            const c = Array.isArray(x.churches) ? x.churches[0] : x.churches;
            return (
              <div key={x.user_id} className="card">
                <p className="text-lg text-gold-light">{x.display_name || "Nom non renseigné"}</p>
                <p className="text-sm text-ivory/70">
                  {c?.name ?? "Église non indiquée"} · inscrit le {new Date(x.consent_at).toLocaleDateString("fr-FR")}
                </p>
                {x.contact && <p className="mt-1 text-sm">{x.contact}</p>}
              </div>
            );
          })}
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
