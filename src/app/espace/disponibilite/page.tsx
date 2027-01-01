"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Church = { id: string; name: string };
type Pastor = {
  id: string; slot: string; full_name: string | null;
  available: boolean | null; available_until: string | null; availability_note: string | null;
};

const SLOT_LABEL: Record<string, string> = {
  principal: "Pasteur principal", adjoint: "Pasteure assistante",
  pasteur_1: "Pasteur 1", pasteur_2: "Pasteur 2", pasteur_3: "Pasteur 3",
};
const ORDER = ["principal", "adjoint", "pasteur_1", "pasteur_2", "pasteur_3"];

function isOn(p: Pastor): boolean {
  return p.available === true && (!p.available_until || new Date(p.available_until).getTime() > Date.now());
}
function until(p: Pastor): string {
  if (!p.available_until) return "jusqu'à nouvel ordre";
  return "jusqu'à " + new Date(p.available_until).toLocaleString("fr-FR", { weekday: "short", hour: "2-digit", minute: "2-digit" });
}

export default function Page() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [churches, setChurches] = useState<Church[]>([]);
  const [churchId, setChurchId] = useState("");
  const [pastors, setPastors] = useState<Pastor[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (id: string) => {
    const { data } = await supabaseBrowser()
      .from("church_pastors")
      .select("id,slot,full_name,available,available_until,availability_note")
      .eq("church_id", id);
    const list = ((data ?? []) as Pastor[]).sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot));
    setPastors(list);
    const n: Record<string, string> = {};
    for (const p of list) n[p.id] = p.availability_note ?? "";
    setNotes(n);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        setSignedIn(true);
        const { data: roles } = await sb.from("user_roles").select("role,church_id");
        const rs = (roles ?? []) as { role: string; church_id: string | null }[];
        const national = rs.some((r) => r.role === "super_admin" || r.role === "international");
        const ids = rs.filter((r) => (r.role === "church_admin" || r.role === "pastor") && r.church_id).map((r) => r.church_id as string);
        const { data: cs } = await sb.from("churches").select("id,name").order("name");
        const list = ((cs ?? []) as Church[]).filter((c) => national || ids.includes(c.id));
        setChurches(list);
        if (list[0]) { setChurchId(list[0].id); await load(list[0].id); }
      } finally {
        setReady(true);
      }
    })();
  }, [load]);

  async function setStatus(p: Pastor, mode: "off" | "1h" | "3h" | "tonight" | "open") {
    setBusyId(p.id);
    setMsg(null);
    const now = new Date();
    let available = true;
    let untilDate: Date | null = null;
    if (mode === "off") available = false;
    if (mode === "1h") untilDate = new Date(now.getTime() + 3600 * 1000);
    if (mode === "3h") untilDate = new Date(now.getTime() + 3 * 3600 * 1000);
    if (mode === "tonight") { untilDate = new Date(now); untilDate.setHours(23, 59, 0, 0); }
    const { data, error } = await supabaseBrowser()
      .from("church_pastors")
      .update({
        available,
        available_until: untilDate ? untilDate.toISOString() : null,
        availability_note: (notes[p.id] ?? "").trim() || null,
        availability_updated_at: now.toISOString(),
      })
      .eq("id", p.id)
      .select("id");
    setBusyId(null);
    if (error || !data || data.length === 0) return setMsg("Modification impossible. Vous n'avez peut-être pas l'autorisation.");
    setMsg("Disponibilité mise à jour. Elle apparaît sur le site en moins d'une minute.");
    await load(churchId);
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Disponibilité des pasteurs</h1>
      <p className="mb-8 text-ivory/70">Les visiteurs ne voient les boutons « Appeler » et « WhatsApp » que lorsque le pasteur est disponible.</p>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !signedIn && (
        <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>
      )}
      {ready && signedIn && churches.length === 0 && <p className="placeholder-note">Aucune église n'est rattachée à votre compte.</p>}

      {ready && signedIn && churches.length > 0 && (
        <div className="space-y-6">
          <div className="card">
            <label className="block"><span className="text-sm text-ivory/80">Église</span>
              <select value={churchId} onChange={(e) => { setChurchId(e.target.value); setMsg(null); void load(e.target.value); }} className={field}>
                {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
          </div>

          {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
          {pastors.length === 0 && <p className="placeholder-note">Aucun pasteur n'est encore enregistré pour cette église. Ajoutez-les dans « Gérer les églises ».</p>}

          {pastors.map((p) => {
            const on = isOn(p);
            const dis = busyId === p.id;
            return (
              <div key={p.id} className="card space-y-4">
                <div>
                  <p className="eyebrow">{SLOT_LABEL[p.slot] ?? p.slot}</p>
                  <h2 className="text-2xl text-gold-light">{p.full_name}</h2>
                  <p className={"mt-1 text-sm font-semibold " + (on ? "text-gold-dark" : "text-ivory/60")}>
                    {on ? "● Disponible " + until(p) : "Non disponible actuellement"}
                  </p>
                </div>
                <label className="block"><span className="text-sm text-ivory/80">Note pour les visiteurs (par exemple : « Du lundi au vendredi, de 9 h à 12 h »)</span>
                  <input value={notes[p.id] ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [p.id]: e.target.value }))} className={field} /></label>
                <div className="flex flex-wrap gap-2">
                  <button disabled={dis} onClick={() => setStatus(p, "1h")} className="btn-gold px-4 py-2 text-xs disabled:opacity-60">Disponible 1 h</button>
                  <button disabled={dis} onClick={() => setStatus(p, "3h")} className="btn-gold px-4 py-2 text-xs disabled:opacity-60">Disponible 3 h</button>
                  <button disabled={dis} onClick={() => setStatus(p, "tonight")} className="btn-gold px-4 py-2 text-xs disabled:opacity-60">Jusqu'à ce soir</button>
                  <button disabled={dis} onClick={() => setStatus(p, "open")} className="btn-gold px-4 py-2 text-xs disabled:opacity-60">Jusqu'à nouvel ordre</button>
                  <button disabled={dis} onClick={() => setStatus(p, "off")} className="btn-outline px-4 py-2 text-xs disabled:opacity-60">Pas disponible</button>
                </div>
              </div>
            );
          })}
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
