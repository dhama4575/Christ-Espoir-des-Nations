"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type UserRow = { id: string; email: string; name: string; roles: { role: string; church: string | null }[]; active: boolean };
type Church = { id: string; name: string };

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super administrateur national",
  international: "Direction internationale",
  regional: "Responsable régional",
  church_admin: "Administrateur d'église",
  pastor: "Pasteur ou responsable",
  secretary: "Secrétariat de l'Évêché",
  member: "Fidèle",
};
const CREATABLE = ["church_admin", "pastor", "secretary", "international", "regional", "member"];
const NEEDS_CHURCH = ["church_admin", "pastor"];

export default function Page() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [churches, setChurches] = useState<Church[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [role, setRole] = useState("church_admin");
  const [churchId, setChurchId] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const call = useCallback(async (method: string, body?: unknown) => {
    const { data } = await supabaseBrowser().auth.getSession();
    const token = data.session?.access_token ?? "";
    const res = await fetch("/api/admin/utilisateurs", {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string; users?: UserRow[] };
    return { ok: res.ok, json };
  }, []);

  const loadUsers = useCallback(async () => {
    const r = await call("GET");
    if (r.ok && r.json.users) setUsers(r.json.users);
    else setMsg(r.json.error ?? "Impossible de charger les comptes.");
  }, [call]);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (data.user) {
          setSignedIn(true);
          const { data: roles } = await sb.from("user_roles").select("role");
          const ok = (roles ?? []).some((r: { role: string }) => r.role === "super_admin");
          setAllowed(ok);
          if (ok) {
            const { data: cs } = await sb.from("churches").select("id,name").order("name");
            setChurches((cs ?? []) as Church[]);
            await loadUsers();
          }
        }
      } finally {
        setReady(true);
      }
    })();
  }, [loadUsers]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await call("POST", {
      email, password, role, first_name: firstName, last_name: lastName,
      church_id: NEEDS_CHURCH.includes(role) ? churchId : null,
    });
    setBusy(false);
    if (!r.ok) return setMsg(r.json.error ?? "Le compte n'a pas pu être créé.");
    setEmail(""); setPassword(""); setFirstName(""); setLastName("");
    setMsg("Compte créé. Donnez à la personne son e-mail et son mot de passe temporaire.");
    await loadUsers();
  }

  async function toggle(u: UserRow) {
    const r = await call("PATCH", { user_id: u.id, active: !u.active });
    if (!r.ok) return setMsg(r.json.error ?? "Modification impossible.");
    await loadUsers();
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Gérer les comptes</h1>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !signedIn && (
        <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>
      )}
      {ready && signedIn && !allowed && <p className="placeholder-note">Cette page est réservée au super administrateur.</p>}

      {ready && signedIn && allowed && (
        <div className="space-y-10">
          <form onSubmit={create} className="card space-y-5">
            <h2 className="text-2xl text-gold-light">Créer un compte</h2>
            <label className="block"><span className="text-sm text-ivory/80">Prénom</span>
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Nom</span>
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Adresse e-mail</span>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Mot de passe temporaire (10 caractères minimum)</span>
              <input type="text" required minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Rôle</span>
              <select value={role} onChange={(e) => setRole(e.target.value)} className={field}>
                {CREATABLE.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select></label>
            {NEEDS_CHURCH.includes(role) && (
              <label className="block"><span className="text-sm text-ivory/80">Église</span>
                <select required value={churchId} onChange={(e) => setChurchId(e.target.value)} className={field}>
                  <option value="">Choisir une église</option>
                  {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select></label>
            )}
            {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
            <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Création..." : "Créer le compte"}</button>
          </form>

          <div>
            <h2 className="mb-4 text-2xl text-gold-light">Comptes existants</h2>
            <div className="space-y-3">
              {users.map((u) => (
                <div key={u.id} className="card flex items-center justify-between gap-4">
                  <div>
                    <p className="text-lg">{u.name || u.email}</p>
                    <p className="text-xs text-ivory/60">{u.email}</p>
                    <p className="mt-1 text-xs text-ivory/70">
                      {u.roles.length === 0 ? "Aucun rôle" : u.roles.map((r) => ROLE_LABELS[r.role] + (r.church ? " · " + r.church : "")).join(", ")}
                    </p>
                    {!u.active && <p className="mt-1 text-xs font-semibold text-crimson">Compte désactivé</p>}
                  </div>
                  <button onClick={() => toggle(u)} className="btn-outline shrink-0 px-4 py-2 text-xs">{u.active ? "Désactiver" : "Réactiver"}</button>
                </div>
              ))}
            </div>
          </div>
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
