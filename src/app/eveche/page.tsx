import Link from "next/link";
import { LEADERS, MINISTRY } from "@/lib/site";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 60;
export const metadata = { title: "L'Évêché · CEN" };

type Item = { id: string; title: string; published_at: string | null };

export default async function Page() {
  let items: Item[] = [];
  try {
    const { data } = await supabaseServer()
      .from("announcements")
      .select("id,title,published_at")
      .is("church_id", null).eq("visibility", "public").eq("category", "communique")
      .order("published_at", { ascending: false }).limit(3);
    items = (data ?? []) as Item[];
  } catch {
    items = [];
  }
  const evêque = LEADERS[0];

  return (
    <main>
      <section className="bg-bordeaux-dark text-white">
        <div className="mx-auto max-w-4xl px-5 py-16 text-center md:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#F0D77A]">Direction du ministère</p>
          <h1 className="mt-4 text-4xl font-semibold md:text-6xl">L'Évêché</h1>
          <div className="mx-auto mt-6 h-px w-24 bg-[#D4AF37]" />
        </div>
        <div className="h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
      </section>

      <div className="mx-auto max-w-4xl space-y-14 px-5 py-14">
        <section className="grid gap-5 md:grid-cols-2">
          <div className="card border-t-4 border-t-gold">
            <p className="eyebrow">{evêque.role}</p>
            <h2 className="mt-2 text-2xl text-gold-light">{evêque.name}</h2>
          </div>
          <div className="card border-t-4 border-t-gold">
            <p className="eyebrow">Directeur international</p>
            <h2 className="mt-2 text-2xl text-gold-light">{MINISTRY.director}</h2>
          </div>
          <div className="card md:col-span-2">
            <p className="eyebrow">Fondateur</p>
            <h2 className="mt-2 text-2xl text-gold-light">{MINISTRY.founder}</h2>
            <p className="placeholder-note mt-4">La présentation détaillée de l'Évêché sera ajoutée par le secrétariat.</p>
          </div>
        </section>

        <section>
          <p className="eyebrow">Communications officielles</p>
          <h2 className="mt-2 mb-6 text-3xl text-gold-light">Derniers communiqués</h2>
          {items.length === 0 ? (
            <p className="placeholder-note">Aucun communiqué publié pour le moment.</p>
          ) : (
            <div className="space-y-3">
              {items.map((a) => (
                <Link key={a.id} href="/secretariat" className="card block transition hover:-translate-y-0.5">
                  {a.published_at && (
                    <p className="eyebrow">{new Date(a.published_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p>
                  )}
                  <p className="mt-1 text-lg text-gold-light">{a.title}</p>
                </Link>
              ))}
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/secretariat" className="btn-gold">Secrétariat de l'Évêché</Link>
            <Link href="/organisation" className="btn-outline">Tous les responsables</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
