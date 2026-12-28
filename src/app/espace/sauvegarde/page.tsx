"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

const CONTENT = [
  "churches", "church_pastors", "leaders", "themes", "announcements", "events", "church_media",
  "online_meetings", "sermons", "albums", "tracks", "playlists", "playlist_tracks", "gallery_photos",
  "teachings", "site_settings", "donation_campaigns",
];
const PERSONAL = ["profiles", "user_roles", "contact_messages", "directory_entries", "audit_log"];

export default function Page() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const [personal, setPersonal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        setSignedIn(true);
        const { data: roles } = await sb.from("user_roles").select("role");
        setAllowed((roles ?? []).some((r: { role: string }) => r.role === "super_admin"));
      } finally {
        setReady(true);
      }
    })();
  }, []);

  async function run() {
    setBusy(true);
    setMsg(null);
    try {
      const sb = supabaseBrowser();
      const names = personal ? [...CONTENT, ...PERSONAL] : CONTENT;
      const out: Record<string, unknown[]> = {};
      const failed: string[] = [];
      for (const t of names) {
        const { data, error } = await sb.from(t).select("*").limit(20000);
        if (error) failed.push(t);
        else out[t] = data ?? [];
      }
      const payload = { exported_at: new Date().toISOString(), includes_personal_data: personal, tables: out };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `cen-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
      setMsg(failed.length ? `Sauvegarde téléchargée, mais ces rubriques n'ont pas pu être lues : ${failed.join(", ")}.` : "Sauvegarde téléchargée. Gardez ce fichier en lieu sûr.");
    } catch (err) {
      setMsg("Sauvegarde impossible : " + (err instanceof Error ? err.message : "erreur"));
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto max-w-2xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Sauvegarde du site</h1>
      <p className="mb-8 text-ivory/70">Téléchargez une copie de tous les contenus du site dans un fichier. Faites-le régulièrement, par exemple chaque mois.</p>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !signedIn && <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>}
      {ready && signedIn && !allowed && <p className="placeholder-note">Cette page est réservée au super administrateur.</p>}

      {ready && signedIn && allowed && (
        <div className="space-y-6">
          <div className="card space-y-4">
            <p className="text-sm text-ivory/80">Le fichier contient les églises, pasteurs, annonces, événements, cultes, prédications, musique, thèmes, organigramme, galerie, enseignements et réglages. <strong>Les photos et les fichiers audio ne sont pas dedans</strong> : ils restent conservés dans Supabase.</p>
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={personal} onChange={(e) => setPersonal(e.target.checked)} className="mt-1 h-4 w-4" />
              <span>Inclure aussi les données personnelles : comptes, rôles, messages reçus, annuaire, historique. Ce fichier devra alors être protégé avec soin et jamais partagé.</span>
            </label>
          </div>
          {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
          <button onClick={run} disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Préparation..." : "Télécharger la sauvegarde"}</button>
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
