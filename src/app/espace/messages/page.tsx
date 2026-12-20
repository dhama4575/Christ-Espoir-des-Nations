"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Msg = {
  id: string; name: string; contact: string | null; message: string; handled: boolean; created_at: string;
  churches: { name: string } | { name: string }[] | null;
};

export default function Page() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [canDelete, setCanDelete] = useState(false);
  const [items, setItems] = useState<Msg[]>([]);
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser()
      .from("contact_messages")
      .select("id,name,contact,message,handled,created_at,churches(name)")
      .order("created_at", { ascending: false })
      .limit(100);
    setItems((data ?? []) as unknown as Msg[]);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        setSignedIn(true);
        const { data: roles } = await sb.from("user_roles").select("role");
        const rs = ((roles ?? []) as { role: string }[]).map((r) => r.role);
        const ok = rs.some((r) => ["super_admin", "international", "secretary", "church_admin", "pastor"].includes(r));
        setAllowed(ok);
        setCanDelete(rs.some((r) => ["super_admin", "international", "secretary"].includes(r)));
        if (ok) await load();
      } finally {
        setReady(true);
      }
    })();
  }, [load]);

  async function toggle(m: Msg) {
    const { error } = await supabaseBrowser().from("contact_messages").update({ handled: !m.handled }).eq("id", m.id);
    if (error) return setNote("Modification impossible.");
    await load();
  }
  async function remove(m: Msg) {
    if (!window.confirm("Supprimer ce message ?")) return;
    const { error } = await supabaseBrowser().from("contact_messages").delete().eq("id", m.id);
    if (error) return setNote("Suppression impossible.");
    await load();
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Messages reçus</h1>
      <p className="mb-8 text-ivory/70">Les messages envoyés depuis la page Contact. Personne d'autre que vous ne peut les lire.</p>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !signedIn && <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>}
      {ready && signedIn && !allowed && <p className="placeholder-note">Cette page est réservée aux responsables.</p>}

      {ready && signedIn && allowed && (
        <div className="space-y-4">
          {note && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{note}</p>}
          {items.length === 0 && <p className="placeholder-note">Aucun message pour le moment.</p>}
          {items.map((m) => {
            const c = Array.isArray(m.churches) ? m.churches[0] : m.churches;
            return (
              <div key={m.id} className="card space-y-3">
                <div>
                  <p className="text-lg text-gold-light">{m.name}</p>
                  <p className="text-sm text-ivory/70">
                    {m.contact ?? "Pas de coordonnées"} · {new Date(m.created_at).toLocaleString("fr-FR")}{c ? " · " + c.name : " · Secrétariat"}
                  </p>
                  <p className={"mt-1 text-sm font-semibold " + (m.handled ? "text-ivory/60" : "text-gold-dark")}>
                    {m.handled ? "Traité" : "● À traiter"}
                  </p>
                </div>
                <p className="whitespace-pre-line leading-relaxed">{m.message}</p>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => toggle(m)} className="btn-outline px-4 py-2 text-xs">{m.handled ? "Marquer à traiter" : "Marquer comme traité"}</button>
                  {canDelete && <button onClick={() => remove(m)} className="btn-outline px-4 py-2 text-xs">Supprimer</button>}
                </div>
              </div>
            );
          })}
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
