"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

type Demande = { id: string; created_at: string; name: string | null; email: string | null; subject: string; message: string; confidential: boolean; status: string };
const STATUTS: Record<string, string> = { nouveau: "Nouveau", en_priere: "En prière", traite: "Traité" };
const field = "mt-1 w-full rounded-2xl border border-gold/30 bg-white px-4 py-3";

export default function Page() {
  const [f, setF] = useState({ name: "", email: "", subject: "", message: "" });
  const [confidential, setConfidential] = useState(true);
  const [msg, setMsg] = useState("");
  const [list, setList] = useState<Demande[]>([]);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("prayer_requests").select("*").order("created_at", { ascending: false }).limit(100);
    setList((data ?? []) as Demande[]);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Envoi en cours...");
    const { error } = await supabaseBrowser().from("prayer_requests").insert({
      name: f.name.trim() || null, email: f.email.trim() || null,
      subject: f.subject.trim(), message: f.message.trim(), confidential,
    });
    if (error) return setMsg("Envoi impossible. Vérifiez le sujet et le message.");
    setF({ name: "", email: "", subject: "", message: "" });
    setMsg("Votre demande a bien été reçue. Que Dieu vous bénisse.");
    load();
  }

  async function statut(id: string, status: string) {
    const { error } = await supabaseBrowser().from("prayer_requests").update({ status }).eq("id", id);
    if (error) return setMsg("Modification impossible.");
    load();
  }

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <main className="mx-auto max-w-xl px-5 py-10">
      <h1 className="text-3xl text-gold-light">Demande de prière</h1>
      <p className="mb-6 mt-2 text-sm">Confiez-nous votre sujet. Votre demande n’est jamais publiée.</p>
      <form onSubmit={send} className="card space-y-4">
        <label className="block text-sm">Nom (facultatif)
          <input value={f.name} onChange={set("name")} maxLength={120} className={field} /></label>
        <label className="block text-sm">E-mail (facultatif)
          <input type="email" value={f.email} onChange={set("email")} maxLength={200} className={field} /></label>
        <label className="block text-sm">Sujet de prière
          <input required minLength={2} maxLength={150} value={f.subject} onChange={set("subject")} className={field} /></label>
        <label className="block text-sm">Message
          <textarea required minLength={2} maxLength={4000} rows={5} value={f.message} onChange={set("message")} className={field} /></label>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={confidential} onChange={(e) => setConfidential(e.target.checked)} className="mt-1 h-4 w-4" />
          Garder confidentiel (ne pas partager avec l’équipe d’intercession)
        </label>
        <button type="submit" className="btn-gold w-full">Envoyer</button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>

      {list.length > 0 && (
        <section className="mt-10 space-y-3">
          <h2 className="text-2xl text-gold-light">Demandes reçues</h2>
          {list.map((d) => (
            <article key={d.id} className="card space-y-2">
              <p className="text-xs">{new Date(d.created_at).toLocaleDateString("fr-FR")} · {d.confidential ? "Confidentiel" : "Partageable"}</p>
              <h3 className="font-bold">{d.subject}</h3>
              <p className="whitespace-pre-line text-sm">{d.message}</p>
              <p className="text-xs">{d.name ?? "Anonyme"}{d.email ? " · " + d.email : ""}</p>
              <select value={d.status} onChange={(e) => statut(d.id, e.target.value)} className={field} aria-label="Statut">
                {Object.entries(STATUTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
