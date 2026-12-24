"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Church = { id: string; name: string };

export default function Page() {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [churches, setChurches] = useState<Church[]>([]);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [churchId, setChurchId] = useState("");
  const [inDir, setInDir] = useState(false);
  const [hadEntry, setHadEntry] = useState(false);
  const [contact, setContact] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        setUserId(data.user.id);
        setEmail(data.user.email ?? "");
        const [cs, pr, dir] = await Promise.all([
          sb.from("churches").select("id,name").order("name"),
          sb.from("profiles").select("first_name,last_name,church_id").eq("id", data.user.id).maybeSingle(),
          sb.from("directory_entries").select("contact").eq("user_id", data.user.id).maybeSingle(),
        ]);
        setChurches((cs.data ?? []) as Church[]);
        const p = pr.data as { first_name: string | null; last_name: string | null; church_id: string | null } | null;
        setFirst(p?.first_name ?? "");
        setLast(p?.last_name ?? "");
        setChurchId(p?.church_id ?? "");
        const d = dir.data as { contact: string | null } | null;
        setHadEntry(Boolean(d));
        setInDir(Boolean(d));
        setContact(d?.contact ?? "");
      } finally {
        setReady(true);
      }
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    try {
      const up = await sb.from("profiles").update({ first_name: first.trim() || null, last_name: last.trim() || null, church_id: churchId || null }).eq("id", userId);
      if (up.error) throw up.error;
      const display = `${first.trim()} ${last.trim()}`.trim();
      if (inDir) {
        const vals = { church_id: churchId || null, contact: contact.trim() || null, display_name: display || null };
        const r = hadEntry
          ? await sb.from("directory_entries").update(vals).eq("user_id", userId)
          : await sb.from("directory_entries").insert({ ...vals, user_id: userId, consent_at: new Date().toISOString() });
        if (r.error) throw r.error;
        setHadEntry(true);
      } else if (hadEntry) {
        const r = await sb.from("directory_entries").delete().eq("user_id", userId);
        if (r.error) throw r.error;
        setHadEntry(false);
      }
      setMsg("Profil enregistré.");
    } catch (err) {
      setMsg("Enregistrement impossible : " + (err instanceof Error ? err.message : "erreur"));
    }
    setBusy(false);
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Mon profil</h1>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !userId && <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>}

      {ready && userId && (
        <form onSubmit={save} className="space-y-6">
          <div className="card space-y-5">
            <p className="text-sm text-ivory/70">Compte : {email}</p>
            <label className="block"><span className="text-sm text-ivory/80">Prénom</span>
              <input value={first} onChange={(e) => setFirst(e.target.value)} maxLength={100} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Nom</span>
              <input value={last} onChange={(e) => setLast(e.target.value)} maxLength={100} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Mon église</span>
              <select value={churchId} onChange={(e) => setChurchId(e.target.value)} className={field}>
                <option value="">Aucune pour le moment</option>
                {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
          </div>

          <div className="card space-y-4">
            <h2 className="text-2xl text-gold-light">Annuaire des fidèles</h2>
            <p className="text-sm text-ivory/70">L'annuaire est facultatif. Si vous y apparaissez, seuls les responsables de votre église et la direction nationale voient votre nom. Il n'est jamais public.</p>
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={inDir} onChange={(e) => setInDir(e.target.checked)} className="mt-1 h-4 w-4" />
              <span>J'accepte d'apparaître dans l'annuaire de mon église. Je peux retirer mon accord à tout moment en décochant cette case.</span>
            </label>
            {inDir && (
              <label className="block"><span className="text-sm text-ivory/80">Contact à partager (facultatif : téléphone ou e-mail)</span>
                <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={200} className={field} /></label>
            )}
          </div>

          {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
          <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Enregistrement..." : "Enregistrer"}</button>
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </form>
      )}
    </main>
  );
}
