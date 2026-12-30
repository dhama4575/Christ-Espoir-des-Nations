import Image from "next/image";
import Link from "next/link";
import Section from "@/components/Section";
import Reveal from "@/components/Reveal";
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
    .map((r) => ({ src: media(r.storage_path), alt: r.caption ?? r.category, caption: r.caption ?? "" }));
  const fixed = PHOTO_GROUPS.flatMap((g) => g.photos).flatMap((p) => {
    const o = rows.find((r) => r.source_file === p.file);
    if (o?.hidden) return [];
    return [{ src: media(o?.storage_path ?? `/galerie/${p.file}`), alt: p.alt, caption: o ? o.caption ?? "" : p.caption }];
  }).slice(0, 4);

  const videoPath = (hero as { value: { video_path?: string | null } } | null)?.value?.video_path ?? null;
  return { live: live.slice(0, 3), news: news as News[], sermons: sermons as Sermon[], photos: [...added, ...fixed], video: videoPath ? media(videoPath) : null };
}

const acces = [
  { href: "/direct", icon: "✝", label: "Cultes en ligne" },
  { href: "/predications", icon: "📖", label: "Prédications" },
  { href: "/music", icon: "♫", label: "CEN MUSIC" },
  { href: "/dons", icon: "♡", label: "Dons" },
];
const gold = "bg-gradient-to-b from-[#F0D77A] to-[#D4AF37] text-bordeaux-dark";

export default async function Home() {
  const { live, news, sermons, photos, video } = await loadHome();
  return (
    <main>
      <section className="relative isolate flex min-h-[82svh] items-center overflow-hidden bg-bordeaux-dark">
        <Image src="/themes/sacerdoce-royaute-2027-2029.jpeg" alt="Thème Sacerdoce et Royauté 2027-2028" fill priority sizes="100vw" className="-z-10 object-cover" />
        {video && <HeroVideo src={video} poster="/themes/sacerdoce-royaute-2027-2029.jpeg" />}
        <div className="absolute inset-0 -z-10" style={{ background: "radial-gradient(circle at 50% 35%, rgba(109,40,217,0.55), rgba(23,6,47,0.94) 75%)" }} />
        <div className="fade-up mx-auto w-full max-w-5xl px-5 pb-24 pt-14 text-center">
          <Image src="/brand/logo-cen.jpeg" alt="Logo CEN" width={96} height={96} className="mx-auto h-24 w-24 rounded-full object-cover" style={{ border: "3px solid #D4AF37", borderRadius: "50%", boxShadow: "0 0 50px rgba(240,215,122,0.55)" }} />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.35em] text-[#F0D77A]">Thème 2027 - 2028</p>
          <h1 className="mt-3 text-5xl font-semibold text-white md:text-7xl">Sacerdoce <span className="block text-[#F0D77A]">et Royauté</span></h1>
          <p className="mx-auto mt-5 max-w-xl text-lg italic text-white/90">« {MINISTRY.vision} »</p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/direct" className={`w-full max-w-xs rounded-full px-7 py-4 text-sm font-bold uppercase tracking-widest shadow-glow ${gold}`}>Rejoindre un culte</Link>
            <Link href="/eglises" className="w-full max-w-xs rounded-full border border-white/70 px-7 py-4 text-sm font-semibold uppercase tracking-widest text-white">Trouver une église</Link>
          </div>
        </div>
      </section>

      <nav aria-label="Accès rapide" className="relative z-10 mx-auto -mt-12 grid max-w-3xl grid-cols-2 gap-3 px-5 md:grid-cols-4">
        {acces.map((a) => (
          <Link key={a.href} href={a.href} className="card block p-4 text-center">
            <span className="block text-2xl text-[#a3811c]">{a.icon}</span>
            <span className="mt-1 block text-sm font-semibold text-gold-light">{a.label}</span>
          </Link>
        ))}
      </nav>

      <Reveal>
        <Section eyebrow="Le ministère" title="Qui sommes-nous">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="card md:col-span-2">
              <p className="text-lg leading-relaxed">{MINISTRY.history}</p>
              <p className="mt-4 text-ivory/70">Fondateur : {MINISTRY.founder} · Directeur international : {MINISTRY.director}</p>
              <Link href="/ministere" className="btn-outline mt-5">Découvrir le ministère</Link>
            </div>
            <div className="rounded-2xl bg-bordeaux p-7 text-white shadow-glow">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F0D77A]">Vision</p>
              <p className="mt-2 font-display text-2xl">{MINISTRY.vision}</p>
              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-[#F0D77A]">Mission</p>
              <p className="mt-2 font-display text-2xl">{MINISTRY.mission}</p>
            </div>
          </div>
        </Section>
      </Reveal>

      {photos.length > 0 && (
        <div className="bg-ink-soft">
          <Reveal>
            <Section eyebrow="Galerie" title="En images">
              <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3">
                {photos.map((p) => (
                  <Link key={p.src} href="/galerie" className="relative block w-[82%] shrink-0 snap-center overflow-hidden rounded-2xl bg-bordeaux-dark sm:w-[360px]" style={{ aspectRatio: "4 / 5" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.src} alt="" loading="lazy" aria-hidden className="absolute inset-0 h-full w-full scale-125 object-cover opacity-50 blur-xl" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.src} alt={p.alt} loading="lazy" className="absolute inset-0 h-full w-full object-contain" />
                  </Link>
                ))}
              </div>
              <div className="mt-5"><Link href="/galerie" className="btn-outline">Voir toute la galerie</Link></div>
            </Section>
          </Reveal>
        </div>
      )}

      <Reveal>
        <Section id="cultes" eyebrow="En direct" title="Cultes en ligne">
          {live.length === 0 ? (
            <p className="placeholder-note bg-white">Aucun culte en direct ni programmé pour le moment.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {live.map((m) => (
                <Link key={m.id} href={`/direct/${m.id}`} className="card block">
                  {m.is_live && <p className="mb-2 inline-flex rounded-full bg-bordeaux px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white">● En direct</p>}
                  <p className="eyebrow">{m.kind === "jitsi" ? "Réunion en ligne" : "Culte sur YouTube"}</p>
                  <p className="mt-2 font-display text-xl text-gold-light">{m.title}</p>
                  <p className="mt-1 text-sm text-ivory/70">{dt(m.starts_at)}</p>
                </Link>
              ))}
            </div>
          )}
          <div className="mt-5"><Link href="/direct" className="btn-outline">Tous les cultes en ligne</Link></div>
        </Section>
      </Reveal>

      <div className="bg-ink-soft">
        <Reveal>
          <Section eyebrow="Communication" title="Actualités">
            {news.length === 0 ? (
              <p className="placeholder-note">Aucune actualité publiée pour le moment.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {news.map((a) => (
                  <Link key={a.id} href="/actualites" className="card block">
                    {a.published_at && <p className="eyebrow">{jour(a.published_at)}</p>}
                    <p className="mt-2 font-display text-xl text-gold-light">{a.title}</p>
                    {a.body && <p className="mt-2 line-clamp-3 text-sm text-ivory/70">{a.body}</p>}
                  </Link>
                ))}
              </div>
            )}
            <div className="mt-5"><Link href="/actualites" className="btn-outline">Toutes les actualités</Link></div>
          </Section>
        </Reveal>
      </div>

      <Reveal>
        <Section eyebrow="Bibliothèque" title="Dernières prédications">
          {sermons.length === 0 ? (
            <p className="placeholder-note">Aucune prédication publiée pour le moment.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {sermons.map((s) => (
                <Link key={s.id} href="/predications" className="card block overflow-hidden p-0">
                  {s.youtube_video_id && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`https://i.ytimg.com/vi/${s.youtube_video_id}/hqdefault.jpg`} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                  )}
                  <div className="p-5">
                    <p className="font-display text-lg text-gold-light">{s.title}</p>
                    <p className="mt-1 text-sm text-ivory/70">{s.preacher ?? ""}{s.preacher && s.preached_on ? " · " : ""}{s.preached_on ? jour(s.preached_on) : ""}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/predications" className="btn-outline">Toutes les prédications</Link>
            <Link href="/music" className="btn-gold">Écouter CEN MUSIC</Link>
          </div>
        </Section>
      </Reveal>

      <div className="bg-ink-soft">
        <Reveal>
          <Section eyebrow="Implantations" title="Nos églises">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              {CHURCHES.map((c) => (
                <Link key={c.slug} href={`/eglises/${c.slug}`} className="rounded-2xl p-4 text-white shadow-glow" style={{ background: "linear-gradient(145deg, #5B21B6, #24094f)", borderTop: "3px solid #D4AF37" }}>
                  <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#F0D77A]">{c.status}</span>
                  <span className="mt-1 block font-display text-lg">{c.name}</span>
                </Link>
              ))}
            </div>
          </Section>
        </Reveal>
      </div>

      <Reveal>
        <section className="mx-auto max-w-6xl px-5 py-12">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl bg-bordeaux p-8 text-white shadow-glow">
              <h2 className="font-display text-2xl text-[#F0D77A]">Soutenir le ministère</h2>
              <p className="mt-2 text-white/90">Dîmes, offrandes et dons pour l&apos;œuvre de Dieu.</p>
              <Link href="/dons" className={`mt-5 inline-flex rounded-full px-6 py-3 text-sm font-semibold uppercase tracking-widest ${gold}`}>Dons et offrandes</Link>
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
