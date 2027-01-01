"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

type T = { id: string; created_at: string; name: string; message: string; status: string };
const field = "mt-1 w-full rounded-2xl border border-gold/30 bg-white px-4 py-3";

export default function Page() {
  const [list, setList] = useState<T[]>([]);
  const [admin, setAdmin] = useState(false);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const { data } = await sb.from("testimonials").select("id,created_at,name,message,status").order("created_at", { ascending: false }).limit(100);
    setList((data ?? []) as T[]);
    const { data: roles } = await sb.from("user_roles").select("role");
    setAdmin(Boolean(roles?.some((r: { role: string }) => r.role === "super_admin" || r.role === "international")));
  }, []);

  useEffect(() => { load(); }, [load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabaseBrowser().from("testimonials").insert({ name: name.trim(), message: message.trim(), consent });
    if (error) return setMsg("Envoi impossible. Le témoignage doit faire au moins 10 caractères.");
    setName("");
    setMessage("");
    setConsent(false);
    setMsg("Merci ! Votre témoignage sera relu avant publication.");
    load();
  }

  async function moderer(id: string, status: string) {
    const { error } = await supabaseBrowser().from("testimonials").update({ status }).eq("id", id);
    if (error) return setMsg("Modification impossible.");
    load();
  }

  const publies = list.filter((t) => t.status === "publie");
  const autres = admin ? list.filter((t) => t.status !== "publie") : [];

  const carte = (t: T) => (
    <article key={t.id} className="card space-y-3">
      <p className="whitespace-pre-line leading-relaxed">{t.message}</p>
      <p className="text-sm font-bold">{t.name}</p>
      {admin && (
        <div className="flex gap-2">
          {t.status !== "publie" && <button type="button" onClick={() => moderer(t.id, "publie")} className="btn-gold px-4 py-2 text-xs">Publier</button>}
          {t.status !== "refuse" && <button type="button" onClick={() => moderer(t.id, "refuse")} className="btn-outline px-4 py-2 text-xs">{t.status === "publie" ? "Retirer" : "Refuser"}</button>}
        </div>
      )}
    </article>
  );

  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="mb-6 text-3xl text-gold-light">Témoignages</h1>

      {autres.length > 0 && (
        <section className="mb-8 space-y-3">
          <h2 className="text-xl">À relire</h2>
          {autres.map(carte)}
        </section>
      )}

      <section className="space-y-3">
        {publies.length === 0 && <p className="placeholder-note">Aucun témoignage publié pour le moment.</p>}
        {publies.map(carte)}
      </section>

      <form onSubmit={send} className="card mt-8 space-y-4">
        <h2 className="text-xl">Partager mon témoignage</h2>
        <label className="block text-sm">Nom ou prénom
          <input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
        <label className="block text-sm">Témoignage
          <textarea required minLength={10} maxLength={3000} rows={6} value={message} onChange={(e) => setMessage(e.target.value)} className={field} /></label>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4" />
          J’accepte que mon nom et mon témoignage soient publiés sur le site.
        </label>
        <button type="submit" className="btn-gold w-full">Envoyer</button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>
        </main>
  );
}

