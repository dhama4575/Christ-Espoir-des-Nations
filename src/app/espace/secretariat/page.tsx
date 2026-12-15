"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Contact = { presentation?: string; whatsapp?: string; phone?: string; email?: string };

export default function Page() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [presentation, setPresentation] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        setSignedIn(true);
        const { data: roles } = await sb.from("user_roles").select("role");
        const ok = (roles ?? []).some((r: { role: string }) => ["super_admin", "international", "secretary"].includes(r.role));
        setAllowed(ok);
        if (ok) {
          const { data: s } = await sb.from("site_settings").select("value").eq("key", "secretariat").maybeSingle();
          const v = ((s as { value: Contact } | null)?.value ?? {}) as Contact;
          setPresentation(v.presentation ?? "");
          setWhatsapp(v.whatsapp ?? "");
          setPhone(v.phone ?? "");
          setEmail(v.email ?? "");
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const value: Contact = {
      presentation: presentation.trim(), whatsapp: whatsapp.trim(), phone: phone.trim(), email: email.trim(),
    };
    const { error } = await supabaseBrowser().from("site_settings").upsert({ key: "secretariat", value }, { onConflict: "key" });
    setBusy(false);
    setMsg(error ? "Enregistrement impossible. Vous n'avez peut-être pas l'autorisation." : "Coordonnées enregistrées.");
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Secrétariat de l'Évêché</h1>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !signedIn && (
        <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>
      )}
      {ready && signedIn && !allowed && <p className="placeholder-note">Cette page est réservée à la direction nationale et au secrétariat.</p>}

      {ready && signedIn && allowed && (
        <form onSubmit={save} className="card space-y-5">
          <label className="block"><span className="text-sm text-ivory/80">Présentation du secrétariat</span>
            <textarea rows={4} value={presentation} onChange={(e) => setPresentation(e.target.value)} className={field} /></label>
          <label className="block"><span className="text-sm text-ivory/80">WhatsApp du secrétariat (avec l'indicatif du pays, par exemple 241...)</span>
            <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={field} inputMode="tel" /></label>
          <label className="block"><span className="text-sm text-ivory/80">Téléphone</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className={field} inputMode="tel" /></label>
          <label className="block"><span className="text-sm text-ivory/80">E-mail</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></label>
          {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
          <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Enregistrement..." : "Enregistrer"}</button>
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </form>
      )}
    </main>
  );
}
