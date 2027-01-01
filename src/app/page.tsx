import Image from "next/image";
import Link from "next/link";
import HeroVideo from "@/components/HeroVideo";
import { MINISTRY, CHURCHES } from "@/lib/site";
import { PHOTO_GROUPS } from "@/lib/content";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 30;

type Live = { id: string; title: string; kind: string; starts_at: string; is_live: boolean };
type News = { id: string; title: string; body: string | null; published_at: string | null };
type Sermon = { id: string; title: string; preacher: string | null; preached_on: string | null; youtube_video_id: string | null };
type Gallery = { id: string; caption: string | null; category: string; storage_path: string; hidden: boolean; source_file: string | null };

const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const media = (p: string) => (p.startsWith("/") ? p : `${base}/storage/v1/object/public/media/${p}`);
const jour = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const dt = (iso: string) => new Date(iso).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

async function loadHome() {
  const sb = supabaseServer();
  const safe = async <T,>(f: () => PromiseLike<{ data: T | null }>, fallback: T): Promise<T> => {
    try { const r = await f(); return r.data ?? fallback; } catch { return fallback; }
  };
  const [meetings, news, sermons, gallery, hero] = await Promise.all([
    safe(() => sb.from("online_meetings").select("id,title,kind,starts_at,is_live").eq("visibility", "public").order("starts_at", { ascending: false }).limit(20), [] as Live[]),
    safe(() => sb.from("announcements").select("id,title,body,published_at").is("church_id", null).eq("visibility", "public").eq("category", "annonce").order("published_at", { ascending: false }).limit(3), [] as News[]),
    safe(() => sb.from("sermons").select("id,title,preacher,preached_on,youtube_video_id").eq("visibility", "public").order("preached_on", { ascending: false, nullsFirst: false }).limit(3), [] as Sermon[]),
    safe(() => sb.from("gallery_photos").select("id,caption,category,storage_path,hidden,source_file").order("created_at", { ascending: false }).limit(300), [] as Gallery[]),
    safe(() => sb.from("site_settings").select("value").eq("key", "hero").maybeSingle(), null as { value: { video_path?: string | null } } | null),
  ]);
  const limit = Date.now() - 3 * 3600 * 1000;
  const live = (meetings as Live[]).filter((m) => m.is_live || new Date(m.starts_at).getTime() >= limit);
  live.sort((a, b) => Number(b.is_live) - Number(a.is_live) || new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());

  const rows = gallery as Gallery[];
  const added = rows.filter((r) => !r.source_file && !r.hidden).slice(0, 4)
    .map((r) => ({ src: media(r.storage_path), alt: r.caption ?? r.category }));
  const fixed = PHOTO_GROUPS.flatMap((g) => g.photos).flatMap((p) => {
    const o = rows.find((r) => r.source_file === p.file);
    if (o?.hidden) return [];
    return [{ src: media(o?.storage_path ?? `/galerie/${p.file}`), alt: p.alt }];
  }).slice(0, 4);

  const videoPath = (hero as { value: { video_path?: string | null } } | null)?.value?.video_path ?? null;
  return { live: live.slice(0, 3), news: news as News[], sermons: sermons as Sermon[], photos: [...added, ...fixed], video: videoPath ? media(videoPath) : null };
}

const acces = [
  { href: "/direct", label: "Cultes", d: "M3 7h12v10H3zM15 10l6-3v10l-6-3" },
  { href: "/predications", label: "Prédications", d: "M12 6c-2-2-5-2-9-1v14c4-1 7-1 9 1 2-2 5-2 9-1V5c-4-1-7-1-9 1zM12 6v14" },
  { href: "/music", label: "Musique", d: "M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H4zM17 14h3v6h-3z" },
  { href: "/dons", label: "Dons", d: "M12 20S3 15 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 15 12 20 12 20z" },
];

const row = "flex snap-x gap-3 overflow-x-auto px-4 pb-4";
const tile = "w-[76%] max-w-[300px] shrink-0 snap-start overflow-hidden rounded-3xl bg-white shadow-lg";

function Titre({ text, href }: { text: string; href: string }) {
  return (
    <div className="mb-3 mt-7 flex items-center justify-between px-4">
      <h2 className="text-xl font-extrabold text-[#1e0b45]">{text}</h2>
      <Link href={href} className="text-xs font-bold text-[#6D28D9]">Tout voir</Link>
    </div>
  );
}

const Vide = ({ text }: { text: string }) => <p className="mx-4 rounded-3xl bg-white p-5 text-sm text-[#6b6480] shadow">{text}</p>;

export default async function Home() {
  const { live, news, sermons, photos, video } = await loadHome();
  return (
    <main className="mx-auto max-w-3xl pb-6">
      <section className="relative isolate mx-3 mt-3 flex min-h-[420px] items-end overflow-hidden rounded-[32px] bg-[#24094f] shadow-2xl">
        <Image src="/themes/sacerdoce-royaute-2027-2029.jpeg" alt="Thème Sacerdoce et Royauté 2027-2028" fill priority sizes="(max-width: 768px) 100vw, 768px" className="-z-10 object-cover" />
        {video && <HeroVideo src={video} poster="/themes/sacerdoce-royaute-2027-2029.jpeg" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#12042b] via-[#12042b]/60 to-transparent" />
        <div className="w-full p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#F0D77A]">Thème 2027 - 2028</p>
          <h1 className="mt-1 text-4xl font-extrabold leading-none text-white">Sacerdoce et Royauté</h1>
          <div className="mt-4 flex gap-2">
            <Link href="/direct" className="flex-1 rounded-full bg-[#F0D77A] px-4 py-3 text-center text-sm font-bold text-[#1e0b45]">Rejoindre un culte</Link>
            <Link href="/eglises" className="flex-1 rounded-full bg-white/20 px-4 py-3 text-center text-sm font-bold text-white backdrop-blur">Nos églises</Link>
          </div>
        </div>
      </section>

      <nav aria-label="Raccourcis" className="mt-5 grid grid-cols-4 px-3">
        {acces.map((a) => (
          <Link key={a.href} href={a.href} className="flex flex-col items-center gap-2 active:scale-95">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#6D28D9] to-[#24094f] text-[#F0D77A] shadow-lg">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={a.d} /></svg>
            </span>
            <span className="text-xs font-semibold text-[#1e0b45]">{a.label}</span>
          </Link>
        ))}
      </nav>

      <Titre text="En direct" href="/direct" />
      {live.length === 0 ? <Vide text="Aucun culte en direct ni programmé pour le moment." /> : (
        <div className={row}>
          {live.map((m) => (
            
