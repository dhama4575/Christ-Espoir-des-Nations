import { supabaseServer } from "@/lib/supabase-server";
import { LEADERS } from "@/lib/site";

export const revalidate = 60;
export const metadata = { title: "Organisation · CEN" };

type Leader = { id: string; full_name: string; title: string; photo_path: string | null };

function photoUrl(path: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return path && base ? `${base}/storage/v1/object/public/media/${path}` : null;
}

async function load(): Promise<Leader[]> {
  try {
    const { data, error } = await supabaseServer()
      .from("leaders").select("id,full_name,title,photo_path")
      .is("church_id", null).eq("is_published", true).order("sort_order");
    if (!error && data && data.length > 0) return data as Leader[];
  } catch {
    /* repli sur la liste de base */
  }
  return LEADERS.map((l, i) => ({ id: String(i), full_name: l.name, title: l.role, photo_path: null }));
}

export default async function Page() {
  const leaders = await load();
  return (
    <main className="mx-auto max-w-6xl px-5 py-16">
      <p className="eyebrow">Direction du ministère</p>
      <h1 className="mt-2 mb-10 text-4xl text-gold-light">Organisation et responsables</h1>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {leaders.map((l) => {
          const img = photoUrl(l.photo_path);
          return (
            <div key={l.id} className="card text-center">
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt={l.full_name} loading="lazy" className="mx-auto mb-4 h-24 w-24 rounded-full border-2 border-gold object-cover" />
              ) : (
                <div className="mx-auto mb-4 h-24 w-24 rounded-full border border-gold/40 bg-bordeaux/40" aria-hidden />
              )}
              <h2 className="text-lg text-gold-light">{l.full_name}</h2>
              <p className="mt-1 text-sm text-ivory/70">{l.title}</p>
            </div>
          );
        })}
      </div>
    </main>
  );
}
