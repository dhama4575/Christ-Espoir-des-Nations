"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";

type Church = { id: string; name: string };

export default function Page() {
  const router = useRouter();
  const [churches, setChurches] = useState<Church[]>([]);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [churchId, setChurchId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabaseBrowser().from("churches").select("id,name").order("name");
        setChurches((data ?? []) as Church[]);
      } catch {
        /* la liste reste vide */
      }
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("Le mot de passe doit avoir au moins 8 caractères.");
    setBusy(true);
    const { data, error: err } = await supabaseBrowser().auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { signup: "member", first_name: first.trim(), last_name: last.trim(), church_id: churchId || "" },
        emailRedirectTo: `${window.location.origin}/espace`,
      },
    });
    setBusy(false);
    if (err) {
      setError(/registered|exists/i.test(err.message) ? "Un compte existe déjà avec cet e-mail." : "Inscription impossible pour le moment. Réessayez plus tard.");
      return;
    }
    if (data.session) router.push("/espace");
    else setSent(true);
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  if (sent) {
    return (
      <main className="mx-auto max-w-md px-5 py-16">
        <div className="card">
          <p className="eyebrow">Merci</p>
          <h1 className="mt-2 text-3xl text-gold-light">Vérifiez votre e-mail</h1>
          <p className="mt-3">Un message de confirmation a été envoyé à <strong>{email}</strong>. Ouvrez-le et touchez le lien pour activer votre compte.</p>
          <Link href="/connexion" className="btn-outline mt-6">Aller à la connexion</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <p className="eyebrow text-center">Famille CEN</p>
      <h1 className="mt-2 mb-8 text-center text-4xl text-gold-light">Créer mon compte</h1>
      <form onSubmit={submit} className="card space-y-5">
        <label className="block"><span className="text-sm text-ivory/80">Prénom</span>
          <input required maxLength={100} value={first} onChange={(e) => setFirst(e.target.value)} className={field} autoComplete="given-name" /></label>
        <label className="block"><span className="text-sm text-ivory/80">Nom</span>
          <input required maxLength={100} value={last} onChange={(e) => setLast(e.target.value)} className={field} autoComplete="family-name" /></label>
        <label className="block"><span className="text-sm text-ivory/80">Adresse e-mail</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} autoComplete="email" /></label>
        <label className="block"><span className="text-sm text-ivory/80">Mot de passe (8 caractères minimum)</span>
          <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className={field} autoComplete="new-password" /></label>
        <label className="block"><span className="text-sm text-ivory/80">Mon église (facultatif)</span>
          <select value={churchId} onChange={(e) => setChurchId(e.target.value)} className={field}>
            <option value="">Je choisirai plus tard</option>
            {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></label>
        {error && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{error}</p>}
        <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Création..." : "Créer mon compte"}</button>
        <p className="text-center text-xs text-ivory/60">Vos informations restent privées. Vous déciderez vous-même si vous apparaissez dans l'annuaire.</p>
        <p className="text-center text-sm">Déjà un compte ? <Link href="/connexion" className="font-semibold text-bordeaux">Se connecter</Link></p>
      </form>
    </main>
  );
}
