"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";
import { CHURCHES } from "@/lib/site";

type Row = {
  id: string; name: string; status: string;
  leader_name: string | null; address: string | null; phone: string | null; email: string | null;
  service_hours: unknown;
};

const STATUS: Record<string, string> = { mother: "Église mère", local: "Église locale", annex: "Annexe" };
const ORDER: Record<string, number> = { mother: 0, local: 1, annex: 2 };
const FALLBACK_STATUS: Record<string, string> = { "Église mère": "mother", "Église locale": "local", "Annexe": "annex" };

const TBD = <span className="italic text-ivory/50">À compléter</span>;

export default function Page() {
  const [rows, setRows] = useState<Row[]>(
    CHURCHES.map((c) => ({
      id: c.slug, name: c.name, status: FALLBACK_STATUS[c.status] ?? "local",
      leader_name: null, address: null, phone: null, email: null, service_hours: [],
    }))
  );

  useEffect(() => {
    (async () => {
      try {
        const { data, error } = await supabaseBrowser()
          .from("churches")
          .select("id,name,status,leader_name,address,phone,email,service_hours");
        if (error || !data || data.length === 0) return;
        setRows((data as Row[]).sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9)));
      } catch {
        /* on garde la liste de base */
      }
    })();
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-5 py-16">
      <h1 className="mb-2 text-4xl text-gold-light">Nos églises</h1>
      <p className="mb-10 text-ivory/70">Quatre églises et trois annexes, selon l'organisation communiquée.</p>
      <div className="grid gap-5 md:grid-cols-2">
        {rows.map((c) => {
          const hours = Array.isArray(c.service_hours) ? (c.service_hours as string[]) : [];
          return (
            <article key={c.id} className="card">
              <p className="eyebrow">{STATUS[c.status] ?? c.status}</p>
              <h2 className="mt-2 text-2xl text-gold-light">{c.name}</h2>
              <dl className="mt-4 space-y-1 text-sm">
                <div><dt className="inline text-ivory/60">Responsable : </dt><dd className="inline">{c.leader_name ?? TBD}</dd></div>
                <div><dt className="inline text-ivory/60">Adresse : </dt><dd className="inline">{c.address ?? TBD}</dd></div>
                <div><dt className="inline text-ivory/60">Téléphone : </dt><dd className="inline">{c.phone ?? TBD}</dd></div>
                <div><dt className="inline text-ivory/60">E-mail : </dt><dd className="inline">{c.email ?? TBD}</dd></div>
                <div>
                  <dt className="inline text-ivory/60">Horaires des cultes : </dt>
                  <dd className="inline">{hours.length > 0 ? hours.join(" · ") : TBD}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
    </main>
  );
}
