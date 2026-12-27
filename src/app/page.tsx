import Image from "next/image";
import Link from "next/link";
import Section from "@/components/Section";
import Reveal from "@/components/Reveal";
import HeroVideo from "@/components/HeroVideo";
import HomeCarousel, { type Slide } from "@/components/HomeCarousel";
import { MINISTRY, CHURCHES } from "@/lib/site";
import { PHOTO_GROUPS } from "@/lib/content";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 30;

type Live = { id: string; title: string; kind: string; starts_at: string; is_live: boolean };
type News = { id: string; title: string; body: string | null; published_at: string | null };
type Sermon = { id: string; title: string; preacher: string | null; preached_on: string | null; youtube_video_id: string | null };
type Gallery = { id: string; caption: string | null; category: string; storage_path: string };

const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const media = (p: string) => `${base}/storage/v1/object/public/media/${p}`;

async function loadHome() {
  const sb = supabaseServer();
  const safe = async <T,>(f: () => PromiseLike<{ data: T | null }>, fallback: T): Promise<T> => {
    try { const r = await f(); return r.data ?? fallback; } catch { return fallback; }
  };
  const [meetings, news, sermons, gallery, hero] = await Promise.all([
    safe(() => sb.from("online_meetings").select("id,title,kind,starts_at,is_live").eq("visibility", "public").order("starts_at", { ascending: false }).limit(20), [] as Live[]),
    safe(() => sb.from("announcements").select("id,title,body,published_at").is("church_id", null).eq("visibility", "public").eq("category", "annonce").order("published_at", { ascending: false }).limit(3), [] as News[]),
    safe(() => sb.from("sermons").select("id,title,preacher,preached_on,youtube_video_id").eq("visibility", "public").order("preached_on", { ascending: false, nullsFirst: false }).limit(3), [] as Sermon[]),
    safe(() => sb.from("gallery_photos").select("id,caption,category,storage_path").order("created_at", { ascending: false }).limit(4), [] as Gallery[]),
    safe(() => sb.from("site_settings").select("value").eq("key", "hero").maybeSingle(), null as { value: { video_path?: string | null } } | null),
  ]);
  const limit = Date.now() - 3 * 3600 * 1000;
  const live = (meetings as Live[]).filter((m) => m.is_live || new Date(m.starts_at).getTime() >= limit);
  live.sort((a, b) => Number(b.is_live) - Number(a.is_live) || new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  const slides: Slide[] = [
    ...(gallery as Gallery[]).map((g) => ({ src: media(g.storage_path), alt: g.caption ?? g.category, caption: g.caption })),
    ...PHOTO_GROUPS.flatMap((g) => g.photos).slice(0, 4).map((p) => ({ src: `/galerie/${p.file}`, alt: p.alt, caption: p.caption })),
  ];
  const videoPath = (hero as { value: { video_path?: string | null } } | null)?.value?.video_path ?? null;
  return { live: live.slice(0, 3), news: news as News[], sermons: sermons as Sermon[], slides, video: videoPath ? media(videoPath) : null };
}

const dt = (iso: string) =>
  new Date(iso).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export default async function Home() {
  const { live, news, sermons, slides, video } = await loadHome();
  return (
    <main>
      <section className="relative isolate overflow-hidden bg-bordeaux-dark">
        <Image src="/themes/sacerdoce-royaute-2027-2029.jpeg" alt="Thème Sacerdoce et Royauté 2027-2029" fill priority sizes="100vw" className="-z-10 object-cover" />
        {video && <HeroVideo src={video} poster="/themes/sacerdoce-royaute-2027-2029.jpeg" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-bordeaux-dark/85 via-bordeaux-dark/75 to-bordeaux-dark/95" />
        <div className="fade-up mx-auto max-w-5xl px-5 py-24 text-center md:py-36">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#F0D77A]">Thème 2027-2029</p>
          <h1 className="mt-4 text-5xl font-semibold text-white md:text-7xl">Sacerdoce et Royauté</h1>
          <div className="mx-auto mt-6 h-px w-24 bg-[#D4AF37]" />
          <p className="mx-auto mt-6 max-w-xl text-xl italic text-white/90">« {MINISTRY.vision} »</p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/direct" className="inline-flex items-center justify-center rounded-full bg-gradient-to-b from-[#F0D77A] to-[#D4AF37] px-7 py-3 text-sm font-semibold uppercase tracking-widest text-bordeaux-dark shadow-glow transition hover:brightness-105">Rejoindre un culte en ligne</Link>
            <Link href="/eglises" className="inline-flex items-center justify-center rounded-full border border-white/70 px-7 py-3 text-sm font-semibold uppercase tracking-widest text-white transition hover:bg-white/10">Trouver une église</Link>
          </div>
        </div>
      </section>

      <Reveal>
        <Section eyebrow="Le ministère" title="Qui sommes-nous">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="card md:col-span-2">
              <p className="text-lg leading-relaxed">{MINISTRY.history}</p>
              <p className="mt-4 text-ivory/70">Fondateur : {MINISTRY.founder} · Directeur international : {MINISTRY.director}</p>
              <Link href="/ministere" className="btn-outline mt-5">Découvrir le ministère</Link>
            </div>
            <div className="rounded-2xl bg-bordeaux p-6 text-white shadow-glow">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F0D77A]">Vision</p>
              <p className="mt-2 text-lg">{MINISTRY.vision}</p>
              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-[#F0D77A]">Mission</p>
              <p className="mt-2 text-lg">{MINISTRY.mission}</p>
            </div>
          </div>
        </Section>
      </Reveal>

      <div className="bg-ink-soft">
        <Reveal>
          <Section id="cultes" eyebrow="En direct" title="Cultes en ligne">
            {live.length === 0 ? (
              <p className="placeholder-note bg-white">Aucun culte en direct ni programmé pour le moment.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {live.map((m) => (
                  <Link key={m.id} href={`/direct/${m.id}`} className="card block transition hover:-translate-y-1">
                    {m.is_live && <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-bordeaux px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white"><span className="h-2 w-2 animate-pulse rounded-full bg-[#F0D77A]" /> En direct</p>}
                    <p className="eyebrow">{m.kind === "jitsi" ? "Réunion en ligne" : "Culte sur YouTube"}</p>
                    <p className="mt-2 font-display text-xl text-gold-light">{m.title}</p>
                    <p className="mt-1 text-sm text-ivory/70">{dt(m.starts_at)}</p>
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-6"><Link href="/direct" className="btn-outline">Tous les cultes en ligne</Link></div>
          </Section>
        </Reveal>
      </div>

      <Reveal>
        <Section eyebrow="Communication" title="Actualités">
          {news.length === 0 ? (
            <p className="placeholder-note">Aucune actualité publiée pour le moment.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {news.map((a) => (
                <Link key={a.id} href="/actualites" className="card block transition hover:-translate-y-1">
                  {a.published_at && <p className="eyebrow">{new Date(a.published_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p>}
                  <p className="mt-2 font-display text-xl text-gold-light">{a.title}</p>
                  {a.body && <p className="mt-2 line-clamp-3 text-sm text-ivory/70">{a.body}</p>}
                </Link>
              ))}
            </div>
          )}
          <div className="mt-6"><Link href="/actualites" className="btn-outline">Toutes les actualités</Link></div>
        </Section>
      </Reveal>

      {slides.length > 0 && (
        <div className="bg-ink-soft">
          <Reveal>
            <Section eyebrow="Galerie" title="En images">
              <HomeCarousel slides={slides} />
              <div className="mt-6"><Link href="/galerie" className="btn-outline">Voir toute la galerie</Link></div>
            </Section>
          </Reveal>
        </div>
      )}

      <Reveal>
        <Section eyebrow="Bibliothèque" title="Dernières prédications">
          {sermons.length === 0 ? (
            <p className="placeholder-note">Aucune prédication publiée pour le moment.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {sermons.map((s) => (
                <Link key={s.id} href="/predications" className="card block overflow-hidden p-0 transition hover:-translate-y-1">
                  {s.youtube_video_id && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`https://i.ytimg.com/vi/${s.youtube_video_id}/hqdefault.jpg`} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                  )}
                  <div className="p-5">
                    <p className="font-display text-lg text-gold-light">{s.title}</p>
                    <p className="mt-1 text-sm text-ivory/70">{s.preacher ?? ""}{s.preacher && s.preached_on ? " · " : ""}{s.preached_on ? new Date(s.preached_on).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : ""}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/predications" className="btn-outline">Toutes les prédications</Link>
            <Link href="/music" className="btn-gold">Écouter CEN MUSIC</Link>
          </div>
        </Section>
      </Reveal>

      <div className="bg-ink-soft">
        <Reveal>
          <Section eyebrow="Implantations" title="Nos églises">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CHURCHES.map((c) => (
                <Link key={c.slug} href={`/eglises/${c.slug}`} className="card border-t-4 border-t-gold transition hover:-translate-y-1">
                  <p className="eyebrow">{c.status}</p>
                  <p className="mt-2 font-display text-xl text-gold-light">{c.name}</p>
                </Link>
              ))}
            </div>
          </Section>
        </Reveal>
      </div>

      <Reveal>
        <section className="mx-auto max-w-6xl px-5 py-14">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl bg-bordeaux p-8 text-white shadow-glow">
              <h2 className="font-display text-2xl text-[#F0D77A]">Soutenir le ministère</h2>
              <p className="mt-2 text-white/90">Dîmes, offrandes et dons pour l'œuvre de Dieu.</p>
              <Link href="/dons" className="mt-5 inline-flex rounded-full bg-gradient-to-b from-[#F0D77A] to-[#D4AF37] px-6 py-3 text-sm font-semibold uppercase tracking-widest text-bordeaux-dark">Dons et offrandes</Link>
            </div>
            <div className="card">
              <h2 className="font-display text-2xl text-gold-light">Une question ? Une prière ?</h2>
              <p className="mt-2 text-ivory/80">Écrivez-nous, le ministère vous répond.</p>
              <Link href="/contact" className="btn-gold mt-5">Nous contacter</Link>
            </div>
          </div>
        </section>
      </Reveal>
    </main>
  );
}
