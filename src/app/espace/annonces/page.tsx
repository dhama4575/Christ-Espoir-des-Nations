"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Item = { id: string; title: string; published_at: string | null; visibility: string; category: string };

const CATS: Record<string, string> = {
  annonce: "Actualité ou annonce",
  communique: "Communiqué de l'Évêque",
  convocation: "Convocation",
  programme: "Programme officiel",
};

export default function Page() {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [category, setCategory] = useState("annonce");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadItems = useCallback(async () => {
    const { data } = await supabaseBrowser()
      .from("announcements")
      .select("id,title,published_at,visibility,category")
      .is("church_id", null)
      .order("published_at", { ascending: false });
    setItems((data ?? []) as Item[]);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (data.user) {
          setUserId(data.user.id);
          const { data: roles } = await sb.from("user_roles").select("role");
          const ok = (roles ?? []).some((r: { role: string }) => r.role === "super_admin" || r.role === "international" || r.role === "secretary");
          setAllowed(ok);
          if (ok) await loadItems();
        }
      } finally {
        setReady(true);
      }
    })();
  }, [loadItems]);

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setBusy(true);
    setMsg(null);
    const { error } = await supabaseBrowser().from("announcements").insert({
      church_id: null,
      title: title.trim(),
      body: body.trim() || null,
      visibility,
      category,
      author_id: userId,
      published_at: new Date().toISOString(),
    });
    setBusy(false);
    if (error) {
      setMsg("L'annonce n'a pas pu être publiée. Vous n'avez peut-être pas l'autorisation.");
      return;
    }
    setTitle("");
    setBody("");
    setMsg("Annonce publiée.");
    await loadItems();
  }

  async function remove(id: string) {
    if (!window.confirm("Supprimer cette annonce ?")) return;
    const { error } = await supabaseBrowser().from("announcements").delete().eq("id", id);
    if (error) setMsg("Suppression impossible.");
    else await loadItems();
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-ink px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Annonces nationales</h1>

      {!ready && <p className="text-ivory/70">Chargement...</p>}

      {ready && !userId && (
        <div className="card">
          <p>Vous n'êtes pas connecté.</p>
          <Link href="/connexion" className="btn-gold mt-5">Se connecter</Link>
        </div>
      )}

      {ready && userId && !allowed && (
        <p className="placeholder-note">Cette page est réservée à la direction nationale et au secrétariat.</p>
      )}

      {ready && userId && allowed && (
        <div className="space-y-10">
          <form onSubmit={publish} className="card space-y-5">
            <label className="block">
              <span className="text-sm text-ivory/80">Titre</span>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">Texte</span>
              <textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">Type de publication</span>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
                {Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">Qui peut la lire ?</span>
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)} className={field}>
                <option value="public">Tout le monde</option>
                <option value="members">Les membres connectés</option>
              </select>
            </label>
            {msg && <p className="rounded-lg bg-bordeaux/40 px-4 py-3 text-sm">{msg}</p>}
            <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">
              {busy ? "Publication..." : "Publier l'annonce"}
            </button>
          </form>

          <div>
            <h2 className="mb-4 text-2xl text-gold-light">Annonces publiées</h2>
            {items.length === 0 && <p className="placeholder-note">Aucune annonce nationale pour le moment.</p>}
            <div className="space-y-3">
              {items.map((a) => (
                <div key={a.id} className="card flex items-center justify-between gap-4">
                  <div>
                    <p className="text-lg">{a.title}</p>
                    <p className="text-xs text-ivory/60">
                      {CATS[a.category] ?? a.category} · {a.visibility === "public" ? "Tout le monde" : "Membres connectés"}
                    </p>
                  </div>
                  <button onClick={() => remove(a.id)} className="btn-outline shrink-0 px-4 py-2 text-xs">Supprimer</button>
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
