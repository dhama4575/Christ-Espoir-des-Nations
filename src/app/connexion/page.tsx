"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";

export default function Page() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password });
      if (error) {
        setError("E-mail ou mot de passe incorrect.");
        setLoading(false);
        return;
      }
      router.push("/espace");
    } catch {
      setError("Connexion impossible pour le moment. Réessayez plus tard.");
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <p className="eyebrow text-center">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-center text-4xl text-gold-light">Connexion</h1>
      <form onSubmit={onSubmit} className="card space-y-5">
        <label className="block">
          <span className="text-sm text-ivory/80">Adresse e-mail</span>
          <input
            type="email" required autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold"
          />
        </label>
        <label className="block">
          <span className="text-sm text-ivory/80">Mot de passe</span>
          <input
            type="password" required autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold"
          />
        </label>
        {error && <p className="rounded-lg bg-crimson/20 px-4 py-3 text-sm">{error}</p>}
        <button type="submit" disabled={loading} className="btn-gold w-full disabled:opacity-60">
          {loading ? "Connexion..." : "Se connecter"}
        </button>
        <p className="text-center text-sm">
          Pas encore de compte ? <Link href="/inscription" className="font-semibold text-bordeaux">Créer mon compte</Link>
        </p>
             <p className="text-center text-sm"><Link href="/mot-de-passe" className="font-semibold text-bordeaux">Mot de passe oublié ?</Link></p>
        
      </form>
    </main>
  );
}
