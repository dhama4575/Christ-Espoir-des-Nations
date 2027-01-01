"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

export default function Page() {
  const [connected, setConnected] = useState(false);
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getSession().then(({ data }) => setConnected(Boolean(data.session)));
    const { data } = sb.auth.onAuthStateChange((_e, session) => setConnected(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("Patientez...");
    const sb = supabaseBrowser();
    if (connected) {
      const { error } = await sb.auth.updateUser({ password: value });
      setMsg(error ? "Mot de passe refusé. Essayez-en un autre." : "Mot de passe modifié.");
    } else {
      const { error } = await sb.auth.resetPasswordForEmail(value.trim(), { redirectTo: `${window.location.origin}/mot-de-passe` });
      setMsg(error ? "Envoi impossible pour le moment." : "Si un compte existe, un e-mail vient d’être envoyé.");
    }
    setValue("");
  }

  return (
    <main className="mx-auto max-w-md px-5 py-12">
      <h1 className="mb-6 text-3xl text-gold-light">{connected ? "Nouveau mot de passe" : "Mot de passe oublié"}</h1>
      <form onSubmit={submit} className="card space-y-4">
        <label className="block text-sm">
          {connected ? "Nouveau mot de passe (10 caractères minimum)" : "Votre adresse e-mail"}
          <input required value={value} onChange={(e) => setValue(e.target.value)}
            type={connected ? "password" : "email"} minLength={connected ? 10 : undefined}
            autoComplete={connected ? "new-password" : "email"}
            className="mt-1 w-full rounded-2xl border border-gold/30 bg-white px-4 py-3" />
        </label>
        <button type="submit" className="btn-gold w-full">{connected ? "Enregistrer" : "Recevoir le lien"}</button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>
      <Link href="/connexion" className="btn-outline mt-6">Retour à la connexion</Link>
    </main>
  );
}
