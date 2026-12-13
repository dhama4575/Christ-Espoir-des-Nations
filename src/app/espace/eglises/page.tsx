"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Church = {
  id: string; name: string; status: string;
  leader_name: string | null; address: string | null; phone: string | null; email: string | null;
  service_hours: unknown;
};

const STATUS: Record<string, string> = { mother: "Église mère", local: "Église locale", annex: "Annexe" };

function hoursToText(v: unknown): string {
  return Array.isArray(v) ? v.filter((x) => typeof x === "string").join("\n") : "";
}

export default function Page() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [churches, setChurches] = useState<Church[]>([]);
  const [selected, setSelected] = useState("");
  const [leader, setLeader] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [hours, setHours] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function fill(c: Church | undefined) {
    setLeader(c?.leader_name ?? "");
    setAddress(c?.address ?? "");
    setPhone(c?.phone ?? "");
    setEmail(c?.email ?? "");
    setHours(hoursToText(c?.service_hours));
  }

  async function load() {
    const { data } = await supabaseBrowser()
      .from("churches")
      .select("id,name,status,leader_name,address,phone,email,service_hours")
      .order("name");
    const list = (data ?? []) as Church[];
    setChurches(list);
    return list;
  }

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (data.user) {
          setSignedIn(true);
          const { data: roles } = await sb.from("user_roles").select("role");
          const ok = (roles ?? []).some((r: { role: string }) => r.role === "super_admin" || r.role === "international");
          setAllowed(ok);
          if (ok) {
            const list = await load();
            if (list[0]) { setSelected(list[0].id); fill(list[0]); }
          }
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  function choose(id: string) {
    setSelected(id);
    setMsg(null);
    fill(churches.find((c) => c.id === id));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const lines = hours.split("\n").map((l) => l.trim()).filter(Boolean);
    const { data, error } = await supabaseBrowser()
      .from("churches")
      .update({
        leader_name: leader.trim() || null,
        address: address.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        service_hours: lines,
      })
      .eq("id", selected)
      .select("id");
    setBusy(false);
    if (error || !data || data.length === 0) {
      setMsg("Les informations n'ont pas pu être enregistrées. Vous n'avez peut-être pas l'autorisation.");
      return;
    }
    await load();
    setMsg("Informations enregistrées.");
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-ink px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Gérer les églises</h1>

      {!ready && <p className="text-ivory/70">Chargement...</p>}

      {ready && !signedIn && (
        <div className="card">
          <p>Vous n'êtes pas connecté.</p>
          <Link href="/connexion" className="btn-gold mt-5">Se connecter</Link>
        </div>
      )}

      {ready && signedIn && !allowed && (
        <p className="placeholder-note">Cette page est réservée à la direction nationale.</p>
      )}

      {ready && signedIn && allowed && (
        <div className="space-y-8">
          <form onSubmit={save} className="card space-y-5">
            <label className="block">
              <span className="text-sm text-ivory/80">Église</span>
              <select value={selected} onChange={(e) => choose(e.target.value)} className={field}>
                {churches.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({STATUS[c.status] ?? c.status})</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">Responsable (nom du pasteur)</span>
              <input value={leader} onChange={(e) => setLeader(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">Adresse</span>
              <input value={address} onChange={(e) => setAddress(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">Téléphone</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">E-mail</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">Horaires des cultes (une ligne par culte)</span>
              <textarea rows={4} value={hours} onChange={(e) => setHours(e.target.value)} className={field} />
            </label>
            {msg && <p className="rounded-lg bg-bordeaux/40 px-4 py-3 text-sm">{msg}</p>}
            <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">
              {busy ? "Enregistrement..." : "Enregistrer"}
            </button>
          </form>
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
