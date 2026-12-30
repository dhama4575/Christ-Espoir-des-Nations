import { PHOTO_GROUPS } from "@/lib/content";
import { supabaseServer } from "@/lib/supabase-server";
import Galerie, { type Photo } from "./Galerie";

export const revalidate = 60;
export const metadata = { title: "Galerie · CEN" };

type Row = { id: string; category: string; caption: string | null; storage_path: string; hidden: boolean; source_file: string | null };

async function loadDb(): Promise<Row[]> {
  try {
    const { data } = await supabaseServer().from("gallery_photos")
      .select("id,category,caption,storage_path,hidden,source_file").order("created_at", { ascending: false }).limit(300);
    return (data ?? []) as Row[];
  } catch {
    return [];
  }
}

export default async function Page() {
  const rows = await loadDb();
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const url = (path: string) => (path.startsWith("/") ? path : `${base}/storage/v1/object/public/media/${path}`);
  const photos: Photo[] = [];

  for (const g of PHOTO_GROUPS) {
    for (const p of g.photos) {
      const o = rows.find((r) => r.source_file === p.file);
      if (o?.hidden) continue;
      const path = o?.storage_path ?? `/galerie/${p.file}`;
      photos.push({
        key: p.file, id: o?.id ?? null, file: p.file, path, src: url(path), alt: p.alt,
        caption: o ? o.caption ?? "" : p.caption, category: g.title, w: p.w, h: p.h,
      });
    }
  }
  for (const r of rows) {
    if (r.source_file || r.hidden) continue;
    photos.push({
      key: r.id, id: r.id, file: null, path: r.storage_path, src: url(r.storage_path),
      alt: r.caption ?? r.category, caption: r.caption ?? "", category: r.category,
    });
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-16">
      <p className="eyebrow">Médias</p>
      <h1 className="mt-2 mb-10 text-4xl text-gold-light">Galerie</h1>
      <Galerie photos={photos} />
    </main>
  );
}
