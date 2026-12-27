"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";
import ThemesAdmin from "@/components/admin/ThemesAdmin";
import LeadersAdmin from "@/components/admin/LeadersAdmin";
import GalleryAdmin from "@/components/admin/GalleryAdmin";
import TeachingsAdmin from "@/components/admin/TeachingsAdmin";
import GivingAdmin from "@/components/admin/GivingAdmin";
import HeroAdmin from "@/components/admin/HeroAdmin";

type Tab = "themes" | "leaders" | "gallery" | "teachings" | "giving" | "hero";

export default function Page() {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [tab, setTab] = useState<Tab>("themes");

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        setUserId(data.user.id);
        const { data: roles } = await sb.from("user_roles").select("role");
        setAllowed((roles ?? []).some((r: { role: string }) => r.role === "super_admin" || r.role === "international"));
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const tabs: { key: Tab; label: string }[] = [
    { key: "themes", label: "Thèmes prophétiques" },
    { key: "leaders", label: "Organigramme" },
    { key: "gallery", label: "Galerie" },
    { key: "teachings", label: "Enseignements" },
    { key: "giving", label: "Dons" },
    { key: "hero", label: "Vidéo d'accueil" },
  ];

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Contenus du site</h1>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !userId && <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>}
      {ready && userId && !allowed && <p className="placeholder-note">Cette page est réservée à la direction nationale.</p>}

      {ready && userId && allowed && (
        <div className="space-y-8">
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button key={t.key} type="button" onClick={() => setTab(t.key)}
                className={(tab === t.key ? "btn-gold" : "btn-outline") + " px-4 py-2 text-xs"}>{t.label}</button>
            ))}
          </div>
          {tab === "themes" && <ThemesAdmin />}
          {tab === "leaders" && <LeadersAdmin />}
          {tab === "gallery" && <GalleryAdmin userId={userId} />}
          {tab === "teachings" && <TeachingsAdmin userId={userId} />}
          {tab === "giving" && <GivingAdmin />}
          {tab === "hero" && <HeroAdmin />}
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
