import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 30;
export const metadata = { title: "Actualités · CEN" };

type Item = { id: string; title: string; body: string | null; published_at: string | null };

export default async function Page() {
  let items: Item[] = [];
  let failed = false;
  try {
    const { data, error } = await supabaseServer()
      .from("announcements")
      .select("id,title,body,published_at")
      .is("church_id", null)
      .eq("visibility", "public")
      .eq("category", "annonce")
      .order("published_at", { ascending: false })
      .limit(30);
    if (error) failed = true;
    else items = (data ?? []) as Item[];
  } catch {
    failed = true;
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Communication</p>
      <h1 className="mt-2 mb-10 text-4xl text-gold-light">Actualités et annonces</h1>
      {failed && <p className="placeholder-note">Impossible de charger les actualités pour le moment.</p>}
      {!failed && items.length === 0 && <p className="placeholder-note">Aucune actualité publiée pour le moment.</p>}
      <div className="space-y-6">
        {items.map((a) => (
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
