"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super administrateur national",
  international: "Direction internationale",
  regional: "Responsable régional",
  church_admin: "Administrateur d'église",
  pastor: "Pasteur ou responsable",
  secretary: "Secrétariat de l'Évêché",
  member: "Fidèle",
};

type State =
  | { status: "loading" }
  | { status: "out" }
  | { status: "in"; email: string; name: string; roles: string[]; church: { slug: string; name: string } | null }
  | { status: "error" };

export default function Page() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return setState({ status: "out" });
        const [roles, profile] = await Promise.all([
          sb.from("user_roles").select("role"),
          sb.from("profiles").select("first_name,last_name,church_id").eq("id", data.user.id).maybeSingle(),
        ]);
        const name = [profile.data?.first_name, profile.data?.last_name].filter(Boolean).join(" ");
        let church: { slug: string; name: string } | null = null;
        const cid = (profile.data as { church_id?: string | null } | null)?.church_id;
        if (cid) {
          const { data: c } = await sb.from("churches").select("slug,name").eq("id", cid).maybeSingle();
          church = (c as { slug: string; name: string } | null) ?? null;
        }
        setState({
          status: "in",
          email: data.user.email ?? "",
          name,
          roles: (roles.data ?? []).map((r: { role: string }) => r.role),
          church,
        });
      } catch {
        setState({ status: "error" });
      }
    })();
  }, []);

  async function logout() {
    await supabaseBrowser().auth.signOut();
    setState({ status: "out" });
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Mon espace</h1>

      {state.status === "loading" && <p className="text-ivory/70">Chargement...</p>}
      {state.status === "error" && <p className="placeholder-note">Impossible de charger votre espace pour le moment.</p>}

      {state.status === "out" && (
        <div className="card">
          <p>Vous n'êtes pas connecté.</p>
          <Link href="/connexion" className="btn-gold mt-5">Se connecter</Link>
        </div>
      )}

      {state.status === "in" && (
        <div className="space-y-6">
          <div className="card">
            <p className="eyebrow">Compte</p>
            <p className="mt-2 text-xl">{state.name || state.email}</p>
            <p className="text-sm text-ivory/70">{state.email}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {state.roles.length > 0 ? (
                state.roles.map((r) => (
                  <span key={r} className="rounded-full border border-gold/50 px-3 py-1 text-sm text-gold-light">
                    {ROLE_LABELS[r] ?? r}
                  </span>
                ))
              ) : (
                <span className="text-sm text-ivory/70">
                  Aucun rôle n'est attribué à ce compte. Contactez l'administrateur.
                </span>
              )}
            </div>
          </div>
          <div className="card">
            <p className="eyebrow">Pour moi</p>
            <div className="mt-4 flex flex-col gap-3">
              <Link href="/espace/profil" className="btn-gold">Mon profil et l'annuaire</Link>
              {state.church && <Link href={`/eglises/${state.church.slug}`} className="btn-outline">Ma page d'église : {state.church.name}</Link>}
              <Link href="/direct" className="btn-outline">Cultes en direct</Link>
              <Link href="/music" className="btn-outline">CEN MUSIC</Link>
            </div>
          </div>
          {(state.roles.some((r) => ["super_admin", "international", "secretary", "church_admin", "pastor"].includes(r))) && (
            <div className="card">
              <p className="eyebrow">Outils</p>
              <div className="mt-4 flex flex-col gap-3">
                <Link href="/espace/tableau-de-bord" className="btn-gold">Tableau de bord</Link>
                <Link href="/espace/messages" className="btn-gold">Messages reçus</Link>
                {state.roles.some((r) => ["super_admin", "international", "church_admin", "pastor"].includes(r)) && (
                  <Link href="/espace/annuaire" className="btn-gold">Annuaire des fidèles</Link>
                )}
                {state.roles.some((r) => ["super_admin", "international", "secretary"].includes(r)) && (
                  <>
                    <Link href="/espace/annonces" className="btn-gold">Gérer les annonces nationales</Link>
                    <Link href="/espace/secretariat" className="btn-gold">Gérer le secrétariat</Link>
                  </>
                )}
                {state.roles.some((r) => ["super_admin", "international", "church_admin", "pastor"].includes(r)) && (
                  <>
                    <Link href="/espace/eglises" className="btn-gold">Gérer les églises</Link>
                    <Link href="/espace/contenu" className="btn-gold">Publier du contenu</Link>
                    <Link href="/espace/disponibilite" className="btn-gold">Disponibilité des pasteurs</Link>
                    <Link href="/espace/cultes" className="btn-gold">Programmer un culte en ligne</Link>
                    <Link href="/espace/predications" className="btn-gold">Publier une prédication</Link>
                    <Link href="/espace/musique" className="btn-gold">Gérer CEN MUSIC</Link>
                  </>
                )}
                {state.roles.some((r) => ["super_admin", "international"].includes(r)) && (
                  <>
                    <Link href="/espace/site" className="btn-gold">Contenus du site</Link>
                    <Link href="/espace/historique" className="btn-gold">Historique des modifications</Link>
                  </>
                )}
                {state.roles.includes("super_admin") && (
                  <Link href="/espace/comptes" className="btn-gold">Gérer les comptes</Link>
                )}
              </div>
            </div>
          )}
          <p className="placeholder-note">
            D'autres outils de gestion (églises, cultes en ligne) arrivent dans les prochaines étapes.
          </p>
          <button onClick={logout} className="btn-outline">Se déconnecter</button>
        </div>
      )}
    </main>
  );
}
