import Image from "next/image";
import Link from "next/link";
import Section from "@/components/Section";
import { MINISTRY, CHURCHES } from "@/lib/site";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 30;

type Live = { id: string; title: string; kind: string; starts_at: string; is_live: boolean };

// Rubriques sans données réelles : état vide explicite, jamais de faux contenu.
const EMPTY = [
  ["Prochaines activités", "Aucune activité publiée pour le moment."],
  ["Cultes à venir", "Aucun culte programmé pour le moment."],
  ["Prédications récentes", "La bibliothèque arrive bientôt."],
  ["CEN MUSIC", "Espace musical en préparation."],
];

async function loadLive(): Promise<Live[]> {
  try {
    const { data } = await supabaseServer()
      .from("online_meetings")
      .select("id,title,kind,starts_at,is_live")
      .eq("visibility", "public")
      .order("starts_at", { ascending: false })
      .limit(20);
    const limit = Date.now() - 3 * 3600 * 1000;
    const list = ((data ?? []) as Live[]).filter((m) => m.is_live || new Date(m.starts_at).getTime() >= limit);
    list.sort((a, b) => Number(b.is_live) - Number(a.is_live) || new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
    return list.slice(0, 3);
  } catch {
    return [];
  }
}

export default async function Home() {
  const live = await loadLive();
  return (
    <main>
      <section className="relative isolate overflow-hidden bg-bordeaux-dark">
        <Image src="/themes/sacerdoce-royaute-2027-2029.jpeg" alt="Thème Sacerdoce et Royauté 2027-2029" fill priority sizes="100vw" className="-z-10 object-cover" />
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

      <Section eyebrow="Le ministère" title="Qui sommes-nous">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="card md:col-span-2">
            <p className="text-lg leading-relaxed">{MINISTRY.history}</p>
            <p className="mt-4 text-ivory/70">Fondateur : {MINISTRY.founder} · Directeur international : {MINISTRY.director}</p>
          </div>
          <div className="rounded-2xl bg-bordeaux p-6 text-white shadow-glow">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F0D77A]">Vision</p>
            <p className="mt-2 text-lg">{MINISTRY.vision}</p>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-[#F0D77A]">Mission</p>
            <p className="mt-2 text-lg">{MINISTRY.mission}</p>
          </div>
        </div>
      </Section>

      <div className="bg-ink-soft">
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
                  <p className="mt-1 text-sm text-ivory/70">{new Date(m.starts_at).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</p>
                </Link>
              ))}
            </div>
          )}
          <div className="mt-6"><Link href="/direct" className="btn-outline">Tous les cultes en ligne</Link></div>
        </Section>
      </div>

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

      <div className="bg-ink-soft">
        <Section eyebrow="Plateforme" title="Bientôt disponible">
          <div className="grid gap-4 md:grid-cols-2">
            {EMPTY.map(([t, m]) => (
              <div key={t} className="card"><h3 className="text-xl text-gold-light">{t}</h3><p className="placeholder-note mt-3">{m}</p></div>
            ))}
          </div>
        </Section>
      </div>
    </main>
  );
}
