import Link from "next/link";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 15;
export const metadata = { title: "Cultes en direct · CEN" };

type ChurchRef = { name: string };
type M = {
  id: string; title: string; kind: string; starts_at: string; is_live: boolean;
  youtube_video_id: string | null; image_path: string | null; churches: ChurchRef | ChurchRef[] | null;
};

const church = (m: M) => (Array.isArray(m.churches) ? m.churches[0] : m.churches)?.name ?? "Ministère CEN";
const when = (iso: string) => new Date(iso).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Libreville" });
const image = (m: M) => (m.image_path
  ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${m.image_path}`
  : m.youtube_video_id ? `https://i.ytimg.com/vi/${m.youtube_video_id}/hqdefault.jpg` : null);

function Rangee({ titre, items }: { titre: string; items: M[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="mb-4 text-xl font-extrabold text-[#1e0b45]">{titre}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((m) => {
          const img = image(m);
          return (
            <Link key={m.id} href={`/direct/${m.id}`} className="overflow-hidden rounded-3xl bg-white shadow-lg">
              {img && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt="" loading="lazy" className="aspect-video w-full object-cover" />
              )}
              <div className="p-4">
                <p className="text-xs font-bold text-[#6D28D9]">{when(m.starts_at)}</p>
                <p className="mt-1 font-bold text-[#1e0b45]">{m.title}</p>
                <p className="mt-1 text-xs text-[#6b6480]">{church(m)}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default async function Page() {
  const { data, error } = await supabaseServer()
    .from("online_meetings")
    .select("id,title,kind,starts_at,is_live,youtube_video_id,image_path,churches(name)")
    .eq("visibility", "public").order("starts_at", { ascending: false }).limit(60);
  const list = (data ?? []) as unknown as M[];

  const limit = Date.now() - 3 * 3600 * 1000;
  const live = list.filter((m) => m.is_live);
  const upcoming = list.filter((m) => !m.is_live && new Date(m.starts_at).getTime() >= limit).reverse();
  const replays = list.filter((m) => !m.is_live && new Date(m.starts_at).getTime() < limit && m.youtube_video_id).slice(0, 12);
  const main = live[0];

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-5 text-3xl font-extrabold text-[#1e0b45]">Cultes en direct</h1>
      {error && <p className="placeholder-note mb-5">Impossible de charger les cultes pour le moment.</p>}

      {main ? (
        <section className="overflow-hidden rounded-[28px] bg-[#12042b] text-white shadow-2xl">
          {main.youtube_video_id && (
            <iframe src={`https://www.youtube-nocookie.com/embed/${main.youtube_video_id}?rel=0`} title={main.title}
              allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="aspect-video w-full" />
          )}
          <div className="p-5">
            <p className="text-xs font-bold uppercase tracking-widest text-[#F0D77A]">● En direct · {church(main)}</p>
            <h2 className="mt-2 text-xl font-bold text-white">{main.title}</h2>
            <p className="mt-1 text-sm text-white/70">{when(main.starts_at)}</p>
            <Link href={`/direct/${main.id}`} className="mt-4 inline-block rounded-full bg-[#F0D77A] px-6 py-3 text-sm font-bold text-[#1e0b45]">Rejoindre</Link>
          </div>
        </section>
      ) : !error && (
        <section className="rounded-[28px] bg-gradient-to-br from-[#3b0f8c] to-[#12042b] px-6 py-10 text-center text-white shadow-2xl">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#F0D77A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mx-auto" aria-hidden>
            <path d="M3 7h12v10H3zM15 10l6-3v10l-6-3" />
          </svg>
          <h2 className="mt-4 text-xl font-bold text-white">Aucune diffusion en cours</h2>
          <p className="mt-2 text-sm text-white/75">
            {upcoming[0] ? `Prochain rendez-vous : ${upcoming[0].title}, ${when(upcoming[0].starts_at)}.` : "Aucune diffusion n’est actuellement programmée."}
          </p>
          <Link href="/predications" className="mt-5 inline-block rounded-full bg-white/15 px-6 py-3 text-sm font-bold text-white">Écouter les prédications</Link>
        </section>
      )}

      <Rangee titre="Autres directs" items={live.slice(1)} />
      <Rangee titre="À venir" items={upcoming} />
      <Rangee titre="Rediffusions" items={replays} />
    </main>
  );
}
