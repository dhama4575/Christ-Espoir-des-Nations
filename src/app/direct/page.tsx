import Link from "next/link";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 15;
export const metadata = { title: "Cultes en direct · CEN" };

type ChurchRef = { name: string; slug: string };
type M = {
  id: string; title: string; kind: string; description: string | null; starts_at: string;
  is_live: boolean; youtube_video_id: string | null; image_path: string | null;
  churches: ChurchRef | ChurchRef[] | null;
};

function churchName(m: M): string {
  const c = Array.isArray(m.churches) ? m.churches[0] : m.churches;
  return c?.name ?? "";
}
function imageUrl(path: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return path && base ? `${base}/storage/v1/object/public/media/${path}` : null;
}
function when(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

function Card({ m }: { m: M }) {
  const img = imageUrl(m.image_path);
  return (
    <Link href={`/direct/${m.id}`} className="card block overflow-hidden p-0 transition hover:-translate-y-1">
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" loading="lazy" className="h-44 w-full object-cover" />
      )}
      <div className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          {m.is_live && (
            <span className="inline-flex items-center gap-2 rounded-full bg-bordeaux px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#F0D77A]" /> En direct
            </span>
          )}
          <span className="eyebrow">{m.kind === "jitsi" ? "Réunion en ligne" : "Culte sur YouTube"}</span>
        </div>
        <h3 className="mt-2 text-xl text-gold-light">{m.title}</h3>
        <p className="mt-1 text-sm text-ivory/70">{when(m.starts_at)}{churchName(m) ? " · " + churchName(m) : ""}</p>
      </div>
    </Link>
  );
}

export default async function Page() {
  let list: M[] = [];
  let failed = false;
  try {
    const { data, error } = await supabaseServer()
      .from("online_meetings")
      .select("id,title,kind,description,starts_at,is_live,youtube_video_id,image_path,churches(name,slug)")
      .eq("visibility", "public")
      .order("starts_at", { ascending: false })
      .limit(60);
    if (error) failed = true;
    else list = (data ?? []) as unknown as M[];
  } catch {
    failed = true;
  }

  const limit = Date.now() - 3 * 3600 * 1000;
  const live = list.filter((m) => m.is_live);
  const upcoming = list.filter((m) => !m.is_live && new Date(m.starts_at).getTime() >= limit)
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  const replays = list.filter((m) => !m.is_live && new Date(m.starts_at).getTime() < limit && m.youtube_video_id).slice(0, 12);

  return (
    <main className="mx-auto max-w-6xl px-5 py-16">
      <p className="eyebrow">Cultes en ligne</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Cultes et réunions en direct</h1>
      <p className="mb-10 max-w-2xl text-ivory/70">Suivez les cultes sur YouTube et rejoignez les réunions de prière ou d'étude biblique depuis votre navigateur.</p>
      {failed && <p className="placeholder-note mb-8">Impossible de charger les cultes pour le moment.</p>}

      <section className="mb-14">
        <h2 className="mb-5 text-2xl text-gold-light">En direct maintenant</h2>
        {live.length === 0 ? <p className="placeholder-note">Aucun culte en direct pour le moment.</p> : (
          <div className="grid gap-5 md:grid-cols-2">{live.map((m) => <Card key={m.id} m={m} />)}</div>
        )}
      </section>

      <section className="mb-14">
        <h2 className="mb-5 text-2xl text-gold-light">À venir</h2>
        {upcoming.length === 0 ? <p className="placeholder-note">Aucun culte ou réunion programmé pour le moment.</p> : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{upcoming.map((m) => <Card key={m.id} m={m} />)}</div>
        )}
      </section>

      {replays.length > 0 && (
        <section>
          <h2 className="mb-5 text-2xl text-gold-light">Rediffusions</h2>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{replays.map((m) => <Card key={m.id} m={m} />)}</div>
        </section>
      )}
    </main>
  );
}
