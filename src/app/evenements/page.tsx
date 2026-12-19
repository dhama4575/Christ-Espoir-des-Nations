import Link from "next/link";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 30;
export const metadata = { title: "Événements · CEN" };

type ChurchRef = { name: string; slug: string };
type Ev = {
  id: string; title: string; category: string; description: string | null; starts_at: string; location: string | null;
  churches: ChurchRef | ChurchRef[] | null;
};

const CATS: Record<string, string> = {
  evenement: "Événement", culte: "Culte", priere: "Programme de prière",
  chorale: "Chorale", femmes: "Activités des femmes", jeunes: "Activités des jeunes",
};

export default async function Page() {
  let events: Ev[] = [];
  let failed = false;
  try {
    const since = new Date(Date.now() - 6 * 3600 * 1000).toISOString();
    const { data, error } = await supabaseServer()
      .from("events")
      .select("id,title,category,description,starts_at,location,churches(name,slug)")
      .gte("starts_at", since).order("starts_at", { ascending: true }).limit(80);
    if (error) failed = true;
    else events = (data ?? []) as unknown as Ev[];
  } catch {
    failed = true;
  }

  return (
    <main className="mx-auto max-w-4xl px-5 py-16">
      <p className="eyebrow">Calendrier</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Événements et programmes</h1>
      <p className="mb-10 text-ivory/70">Les prochains programmes de toutes les églises du ministère.</p>
      {failed && <p className="placeholder-note mb-8">Impossible de charger les événements pour le moment.</p>}
      {!failed && events.length === 0 && <p className="placeholder-note">Aucun événement programmé pour le moment.</p>}
      <div className="space-y-4">
        {events.map((x) => {
          const c = Array.isArray(x.churches) ? x.churches[0] : x.churches;
          return (
            <article key={x.id} className="card">
              <p className="eyebrow">{CATS[x.category] ?? x.category}</p>
              <h2 className="mt-2 text-xl text-gold-light">{x.title}</h2>
              <p className="mt-1 text-sm text-ivory/70">
                {new Date(x.starts_at).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
                {x.location ? " · " + x.location : ""}
              </p>
              {x.description && <p className="mt-2 whitespace-pre-line leading-relaxed">{x.description}</p>}
              {c && <Link href={`/eglises/${c.slug}`} className="mt-3 inline-block text-sm font-semibold text-bordeaux">{c.name} →</Link>}
            </article>
          );
        })}
      </div>
    </main>
  );
}
