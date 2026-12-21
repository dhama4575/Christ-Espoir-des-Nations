import Image from "next/image";
import { PHOTO_GROUPS } from "@/lib/content";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 60;
export const metadata = { title: "Galerie · CEN" };

type DbPhoto = { id: string; category: string; caption: string | null; storage_path: string };

async function loadDb(): Promise<DbPhoto[]> {
  try {
    const { data } = await supabaseServer().from("gallery_photos")
      .select("id,category,caption,storage_path").order("created_at", { ascending: false }).limit(300);
    return (data ?? []) as DbPhoto[];
  } catch {
    return [];
  }
}

export default async function Page() {
  const db = await loadDb();
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const extra = new Map<string, DbPhoto[]>();
  for (const p of db) extra.set(p.category, [...(extra.get(p.category) ?? []), p]);
  const known = new Set(PHOTO_GROUPS.map((g) => g.title));
  const newGroups = [...extra.keys()].filter((c) => !known.has(c));

  const dbGrid = (list: DbPhoto[]) =>
    list.map((p) => (
      <figure key={p.id} className="card overflow-hidden p-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${base}/storage/v1/object/public/media/${p.storage_path}`} alt={p.caption ?? p.category} loading="lazy" className="h-auto w-full" />
        {p.caption && <figcaption className="p-4 text-sm text-ivory/80">{p.caption}</figcaption>}
      </figure>
    ));

  return (
    <main className="mx-auto max-w-6xl px-5 py-16">
      <p className="eyebrow">Médias</p>
      <h1 className="mt-2 mb-10 text-4xl text-gold-light">Galerie</h1>

      {PHOTO_GROUPS.map((g) => (
        <section key={g.title} className="mb-14">
          <h2 className="mb-6 text-2xl text-gold-light">{g.title}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {g.photos.map((p) => (
              <figure key={p.file} className="card overflow-hidden p-0">
                <Image src={`/galerie/${p.file}`} alt={p.alt} width={p.w} height={p.h} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="h-auto w-full" />
                <figcaption className="p-4 text-sm text-ivory/80">{p.caption}</figcaption>
              </figure>
            ))}
            {dbGrid(extra.get(g.title) ?? [])}
          </div>
        </section>
      ))}

      {newGroups.map((c) => (
        <section key={c} className="mb-14">
          <h2 className="mb-6 text-2xl text-gold-light">{c}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{dbGrid(extra.get(c) ?? [])}</div>
        </section>
      ))}
    </main>
  );
}
