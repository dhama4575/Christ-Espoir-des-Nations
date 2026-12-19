"use client";

import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

type Church = { id: string; name: string };

export default function ContactForm({ churches }: { churches: Church[] }) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [churchId, setChurchId] = useState("");
  const [message, setMessage] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (trap) {
      setDone(true); // robot : on fait semblant, rien n'est enregistré
      return;
    }
    setBusy(true);
    const { error: err } = await supabaseBrowser().from("contact_messages").insert({
      name: name.trim(),
      contact: contact.trim() || null,
      church_id: churchId || null,
      message: message.trim(),
    });
    setBusy(false);
    if (err) {
      setError("Votre message n'a pas pu être envoyé. Vérifiez qu'il contient au moins 5 caractères, puis réessayez.");
      return;
    }
    setDone(true);
    setName(""); setContact(""); setMessage(""); setChurchId("");
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  if (done) {
    return (
      <div className="card">
        <p className="eyebrow">Merci</p>
        <p className="mt-2 text-lg">Votre message a bien été envoyé. Le ministère vous répondra dès que possible.</p>
        <button type="button" onClick={() => setDone(false)} className="btn-outline mt-5">Envoyer un autre message</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-5">
      <label className="block"><span className="text-sm text-ivory/80">Votre nom</span>
        <input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={field} autoComplete="name" /></label>
      <label className="block"><span className="text-sm text-ivory/80">Votre e-mail ou votre téléphone, pour vous répondre</span>
        <input maxLength={200} value={contact} onChange={(e) => setContact(e.target.value)} className={field} /></label>
      <label className="block"><span className="text-sm text-ivory/80">Église concernée (facultatif)</span>
        <select value={churchId} onChange={(e) => setChurchId(e.target.value)} className={field}>
          <option value="">Le ministère (secrétariat)</option>
          {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select></label>
      <label className="block"><span className="text-sm text-ivory/80">Votre message</span>
        <textarea required minLength={5} maxLength={2000} rows={6} value={message} onChange={(e) => setMessage(e.target.value)} className={field} /></label>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} className="hidden" name="website" />
      {error && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{error}</p>}
      <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Envoi..." : "Envoyer le message"}</button>
      <p className="text-xs text-ivory/60">Votre message n'est lu que par le ministère. Il n'est jamais affiché publiquement.</p>
    </form>
  );
}
