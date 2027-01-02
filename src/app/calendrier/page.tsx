import Link from "next/link";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 60;
export const metadata = { title: "Calendrier · CEN" };

type Item = { id: string; title: string; starts_at: string; lieu: string; href: string };

const zone = "Africa/Libreville";
const format = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString("fr-FR", { ...o, timeZone: zone });

async function load(): Promise<Item[]> {
  const sb = supabaseServer();
  const depuis = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
  const [e, m] = await Promise.all([
    sb.from("events").select("id,title,starts_at,location").gte("starts_at", depuis).order("starts_at").limit(100),
    sb.from("online_meetings").select("id,title,starts_at").eq("visibility", "public").gte("starts_at", depuis).order("starts_at").limit(100),
  ]);
  const events = ((e.data ?? []) as { id: string; title: string; starts_at: string; location: string | null }[])
    .map((x) => ({ id: x.id, title: x.title, starts_at: x.starts_at, lieu: x.location ?? "Événement", href: "/evenements" }));
  const cultes = ((m.data ?? []) as { id: string; title: string; starts_at: string }[])
    .map((x) => ({ id: x.id, title: x.title, starts_at: x.starts_at, lieu: "Culte en ligne", href: `/direct/${x.id}` }));
  return [...events, ...cultes].sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
}

export default async function Page() {
  const items = await load();
  const mois = new Map<string, Item[]>();
  for (const i of items) {
    const key = format(i.starts_at, { month: "long", year: "numeric" });
    mois.set(key, [...(mois.get(key) ?? []), i]);
  }
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-3xl font-extrabold text-[#1e0b45]">Calendrier</h1>
      <p className="mb-6 mt-1 text-sm text-[#6b6480]">Heures de Libreville</p>
      {items.length === 0 && <p className="placeholder-note">Aucune activité programmée pour le moment.</p>}
      {Array.from(mois.entries()).map(([nom, liste]) => (
        <section key={nom} className="mb-8">
          <h2 className="mb-3 text-lg font-extrabold capitalize text-[#1e0b45]">{nom}</h2>
          <div className="space-y-3">
            {liste.map((i) => (
              <Link key={i.id} href={i.href} className="flex items-center gap-4 rounded-3xl bg-white p-4 shadow-lg">
                <span className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#6D28D9] to-[#24094f] text-white">
                  <span className="text-2xl font-extrabold leading-none">{format(i.starts_at, { day: "numeric" })}</span>
                  <span className="text-[10px] font-bold uppercase text-[#F0D77A]">{format(i.starts_at, { weekday: "short" })}</span>
                </span>
                <span className="min-w-0">
                  <span className="block font-bold text-[#1e0b45]">{i.title}</span>
                  <span className="block text-xs text-[#6b6480]">{format(i.starts_at, { hour: "2-digit", minute: "2-digit" })} · {i.lieu}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
