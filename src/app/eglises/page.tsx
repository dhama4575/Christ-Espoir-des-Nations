import Link from "next/link";
import { supabaseServer } from "@/lib/supabase-server";
import { CHURCHES } from "@/lib/site";

export const metadata = { title: "Nos églises · CEN" };

type Row = { id: string; slug: string; name: string; status: string; address: string | null; phone: string | null; service_hours: unknown };

const STATUS: Record<string, string> = { mother: "Église mère", local: "Église locale", annex: "Annexe" };
const ORDER: Record<string, number> = { mother: 0, local: 1, annex: 2 };
const FALLBACK: Record<string, string> = { "Église mère": "mother", "Église locale": "local", "Annexe": "annex" };
const clean = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

async function loadRows(): Promise<Row[]> {
  try {
    const { data } = await supabaseServer().from("churches").select("id,slug,name,status,address,phone,service_hours");
    if (data && data.length > 0) return (data as Row[]).sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9));
  } catch {
    /* liste de base */
  }
  return CHURCHES.map((c) => ({ id: c.slug, slug: c.slug, name: c.name, status: FALLBACK[c.status] ?? "local", address: null, phone: null, service_hours: [] }));
}

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").toString().trim();
  const rows = (await loadRows()).filter((c) => clean(`${c.name} ${c.address ?? ""}`).includes(clean(q)));
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-extrabold text-[#1e0b45]">Nos églises</h1>
      <form action="/eglises" className="my-5 flex gap-2">
        <input name="q" defaultValue={q} placeholder="Ville, pays ou nom" aria-label="Rechercher une église" className="min-w-0 flex-1 rounded-full border border-[#5B21B6]/20 bg-white px-5 py-3 text-base" />
        <button type="submit" className="rounded-full bg-[#5B21B6] px-5 text-sm font-bold text-white">Chercher</button>
      </form>
      {q && <p className="mb-4 text-sm text-[#6b6480]">{rows.length} résultat(s) · <Link href="/eglises" className="font-bold text-[#6D28D9]">Tout voir</Link></p>}
      <div className="grid gap-5 sm:grid-cols-2">
        {rows.map((c) => {
          const hours = Array.isArray(c.service_hours) ? (c.service_hours as string[]) : [];
          return (
            <article key={c.id} className="overflow-hidden rounded-3xl bg-white shadow-lg">
              <Link href={`/eglises/${c.slug}`} className="block bg-gradient-to-br from-[#6D28D9] to-[#1e0b45] p-5 text-white">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#F0D77A]">{STATUS[c.status] ?? c.status}</p>
                <h2 className="mt-6 text-lg font-bold leading-snug text-white">{c.name}</h2>
              </Link>
              <div className="space-y-2 p-5 text-sm text-[#4b4462]">
                <p><b>Adresse :</b> {c.address ?? "À compléter"}</p>
                <p><b>Cultes :</b> {hours.length > 0 ? hours.join(" · ") : "À compléter"}</p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Link href={`/eglises/${c.slug}`} className="flex-1 rounded-full bg-[#5B21B6] px-4 py-3 text-center font-bold text-white">Découvrir</Link>
                  {c.address && <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.address)}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#F0D77A] px-4 py-3 font-bold text-[#1e0b45]">Itinéraire</a>}
                  {c.phone && <a href={`tel:${c.phone.replace(/[^+\d]/g, "")}`} className="rounded-full bg-[#5B21B6]/10 px-4 py-3 font-bold text-[#3b0f8c]">Appeler</a>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
