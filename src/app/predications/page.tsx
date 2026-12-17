import SermonList, { type Sermon } from "@/components/SermonList";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 60;
export const metadata = { title: "Prédications et enseignements · CEN" };

type Row = {
  id: string; title: string; category: string; description: string | null;
  preacher: string | null; preached_on: string | null; youtube_video_id: string | null; audio_path: string | null;
  churches: { name: string } | { name: string }[] | null;
};

export default async function Page() {
  let sermons: Sermon[] = [];
  let failed = false;
  try {
    const { data, error } = await supabaseServer()
      .from("sermons")
      .select("id,title,category,description,preacher,preached_on,youtube_video_id,audio_path,churches(name)")
      .eq("visibility", "public")
      .order("preached_on", { ascending: false, nullsFirst: false })
      .limit(200);
    if (error) failed = true;
    else {
      const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
      sermons = ((data ?? []) as unknown as Row[]).map((r) => {
        const c = Array.isArray(r.churches) ? r.churches[0] : r.churches;
        return {
          id: r.id, title: r.title, category: r.category, description: r.description,
          preacher: r.preacher, preached_on: r.preached_on, youtube_video_id: r.youtube_video_id,
          audio_url: r.audio_path ? `${base}/storage/v1/object/public/media/${r.audio_path}` : null,
          church: c?.name ?? null,
        };
      });
    }
  } catch {
    failed = true;
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-16">
      <p className="eyebrow">Bibliothèque</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Prédications et enseignements</h1>
      <p className="mb-10 max-w-2xl text-ivory/70">Retrouvez les prédications, enseignements bibliques, conférences, témoignages et séminaires du ministère.</p>
      {failed && <p className="placeholder-note mb-8">Impossible de charger la bibliothèque pour le moment.</p>}
      <SermonList sermons={sermons} />
    </main>
  );
}
