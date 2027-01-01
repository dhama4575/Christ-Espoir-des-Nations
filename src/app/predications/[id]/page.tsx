import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase-server";

type Sermon = {
  id: string; title: string; description: string | null; preacher: string | null; category: string | null;
  preached_on: string | null; youtube_video_id: string | null; audio_path: string | null;
};
type Props = { params: Promise<{ id: string }> };

const SITE = "https://christ-espoir-des-nations.vercel.app";

async function load(id: string): Promise<Sermon | null> {
  const { data } = await supabaseServer().from("sermons")
    .select("id,title,description,preacher,category,preached_on,youtube_video_id,audio_path")
    .eq("id", id).eq("visibility", "public").maybeSingle();
  return data as Sermon | null;
}

export async function generateMetadata({ params }: Props) {
  const s = await load((await params).id);
  return { title: s ? `${s.title} · CEN` : "Prédication · CEN", description: s?.description?.slice(0, 160) };
}

export default async function Page({ params }: Props) {
  const s = await load((await params).id);
  if (!s) notFound();
  const audio = s.audio_path ? supabaseServer().storage.from("media").getPublicUrl(s.audio_path).data.publicUrl : null;
  const partage = `https://wa.me/?text=${encodeURIComponent(`${s.title} — ${SITE}/predications/${s.id}`)}`;
  const date = s.preached_on ? new Date(s.preached_on).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : null;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      {s.youtube_video_id && (
        <iframe src={`https://www.youtube-nocookie.com/embed/${s.youtube_video_id}`} title={s.title} loading="lazy" allowFullScreen
          className="mb-5 aspect-video w-full rounded-3xl shadow-xl" />
      )}
      {s.category && <p className="text-xs font-bold uppercase tracking-widest text-[#6D28D9]">{s.category.replace(/_/g, " ")}</p>}
      <h1 className="mt-2 text-3xl font-extrabold text-[#1e0b45]">{s.title}</h1>
      <p className="mt-2 text-sm text-[#6b6480]">{[s.preacher, date].filter(Boolean).join(" · ")}</p>
      {audio && <audio controls preload="none" src={audio} className="mt-5 w-full" />}
      {s.description && <p className="mt-5 whitespace-pre-line leading-relaxed text-[#4b4462]">{s.description}</p>}
      <div className="mt-6 flex gap-3">
        <a href={partage} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-full bg-[#5B21B6] py-3 text-center font-bold text-white">Partager sur WhatsApp</a>
        <Link href="/predications" className="rounded-full bg-[#5B21B6]/10 px-6 py-3 font-bold text-[#3b0f8c]">Retour</Link>
      </div>
    </main>
  );
}
