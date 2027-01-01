import Link from "next/link";
import { supabaseServer } from "@/lib/supabase-server";
import { CHURCHES } from "@/lib/site";

export const revalidate = 30;
export const metadata = { title: "Nos églises · CEN" };

type Row = {
  id: string; slug: string; name: string; status: string;
  address: string | null; phone: string | null; service_hours: unknown;
};

const STATUS: Record<string, string> = { mother: "Église mère", local: "Église locale", annex: "Annexe" };
const ORDER: Record<string, number> = { mother: 0, local: 1, annex: 2 };
const FALLBACK: Record<string, string> = { "Église mère": "mother", "Église locale": "local", "Annexe": "annex" };

const PIN = "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.800-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z";
const CLOCK = "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2";
const CHURCH = "M12 2v5M9.500 4.500h5M6 21V11l6-4 6 4v10M3 21h18M10 21v-4a2 2 0 0 1 4 0v4";

function Icon({ d, size = 18 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
      <path d={d} />
    </svg>
  );
}

async function loadRows(): Promise<Row[]> {
  try {
    const { data, error } = await supabaseServer().from("churches").select("id,slug,name,status,address,phone,service_hours");
    if (!error && data && data.length > 0) {
      return (data as Row[]).sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9));
    }
  } catch {
    /* on utilise la liste de base */
  }
  return CHURCHES.map((c) => ({
    id: c.slug, slug: c.slug, name: c.name, status: FALLBACK[c.status] ?? "local",
    address: null, phone: null, service_hours: [],
  }));
}

export default async function Page() {
  const rows = await loadRows();
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-extrabold text-[#1e0b45]">Nos églises</h1>
      <p className="mt-1 mb-6 text-sm text-[#6b6480]">{rows.length} lieux pour vous accueillir</p>
      <div className="grid gap-5 sm:grid-cols-2">
        {rows.map((c) => {
          const hours = Array.isArray(c.service_hours) ? (c.service_hours as string[]) : [];
          return (
            <article key={c.id} className="overflow-hidden rounded-3xl bg-white shadow-lg">
              <Link href={`/eglises/${c.slug}`} className="block bg-gradient-to-br from-[#6D28D9] to-[#1e0b45] p-5 text-white">
                <span className="text-[#F0D77A]"><Icon d={CHURCH} size={34} /></span>
                <p className="mt-6 text-[10px] font-bold uppercase tracking-widest text-[#F0D77A]">{STATUS[c.status] ?? c.status}</p>
                <h2 className="mt-1 text-lg font-bold leading-snug text-white">{c.name}</h2>
              </Link>
              <div className="space-y-3 p-5 text-sm text-[#4b4462]">
                <p className="flex gap-3"><Icon d={PIN} />{c.address ?? "À compléter"}</p>
                <p className="flex gap-3"><Icon d={CLOCK} />{hours.length > 0 ? hours.join(" · ") : "À compléter"}</p>
                <div className="flex gap-2 pt-1">
                  <Link href={`/eglises/${c.slug}`} className="flex-1 rounded-full bg-[#5B21B6] py-3 text-center font-bold text-white">Découvrir</Link>
                  {c.phone && <a href={`tel:${c.phone.replace(/[^+\d]/g, "")}`} className="rounded-full bg-[#5B21B6]/10 px-5 py-3 font-bold text-[#3b0f8c]">Appeler</a>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
