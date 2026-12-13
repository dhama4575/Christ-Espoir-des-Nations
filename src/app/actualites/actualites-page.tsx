"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

type Item = { id: string; title: string; body: string | null; published_at: string | null };

export default function Page() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data, error } = await supabaseBrowser()
          .from("announcements")
          .select("id,title,body,published_at")
          .order("published_at", { ascending: false });
        if (error) throw error;
        setItems((data ?? []) as Item[]);
      } catch {
        setFailed(true);
      }
    })();
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Communication</p>
      <h1 className="mt-2 mb-10 text-4xl text-gold-light">Actualités et annonces</h1>
      {failed && <p className="placeholder-note">Impossible de charger les actualités pour le moment.</p>}
      {!failed && items === null && <p className="text-ivory/70">Chargement...</p>}
      {items && items.length === 0 && <p className="placeholder-note">Aucune actualité publiée pour le moment.</p>}
      <div className="space-y-6">
        {items?.map((a) => (
          <article key={a.id} className="card">
            {a.published_at && (
              <p className="eyebrow">
                {new Date(a.published_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
              </p>
            )}
            <h2 className="mt-2 text-2xl text-gold-light">{a.title}</h2>
            {a.body && <p className="mt-3 whitespace-pre-line text-lg leading-relaxed">{a.body}</p>}
          </article>
        ))}
      </div>
    </main>
  );
}
