import Image from "next/image";
import Link from "next/link";
import Section from "@/components/Section";
import { MINISTRY, CHURCHES } from "@/lib/site";

// Rubriques sans données réelles : état vide explicite, jamais de faux contenu.
const EMPTY = [
  ["Prochaines activités", "Aucune activité publiée pour le moment."],
  ["Cultes à venir", "Aucun culte programmé pour le moment."],
  ["Prédications récentes", "La bibliothèque sera alimentée en phase 4."],
  ["CEN MUSIC", "Espace musical en préparation (phase 4)."],
  ["Témoignages", "Aucun témoignage publié pour le moment."],
  ["Actualités", "Aucune actualité publiée pour le moment."],
];

export default function Home() {
  return (
    <main>
      <section className="relative isolate overflow-hidden">
        <Image src="/themes/sacerdoce-royaute-2027-2029.jpeg" alt="Thème Sacerdoce et Royauté 2027-2029" fill priority sizes="100vw" className="object-cover opacity-40 -z-10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/60 via-ink/70 to-ink" />
        <div className="fade-up mx-auto max-w-6xl px-5 py-24 text-center md:py-36">
          <p className="eyebrow">Thème 2027-2029</p>
          <h1 className="mt-4 text-5xl text-gold-light md:text-7xl">Sacerdoce et Royauté</h1>
          <p className="mx-auto mt-6 max-w-xl text-xl italic text-ivory/80">« {MINISTRY.vision} »</p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="#cultes" className="btn-gold">Rejoindre un culte en ligne</Link>
            <Link href="/eglises" className="btn-outline">Trouver une église</Link>
          </div>
        </div>
      </section>

      <Section eyebrow="Le ministère" title="Qui sommes-nous">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="card md:col-span-2"><p className="text-lg leading-relaxed">{MINISTRY.history}</p>
            <p className="mt-4 text-ivory/70">Fondateur : {MINISTRY.founder} · Directeur international : {MINISTRY.director}</p></div>
          <div className="card"><p className="eyebrow">Vision</p><p className="mt-2">{MINISTRY.vision}</p>
            <p className="eyebrow mt-5">Mission</p><p className="mt-2">{MINISTRY.mission}</p></div>
        </div>
      </Section>

      <Section id="cultes" eyebrow="En direct" title="Cultes en ligne">
        <p className="placeholder-note">Aucun culte en direct actuellement. La diffusion YouTube Live et les salles Jitsi arrivent en phase 3.</p>
      </Section>

      <Section eyebrow="Implantations" title="Nos églises">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CHURCHES.map((c) => (
            <Link key={c.slug} href="/eglises" className="card transition hover:-translate-y-1">
              <p className="eyebrow">{c.status}</p><p className="mt-2 font-display text-xl text-gold-light">{c.name}</p>
            </Link>
          ))}
        </div>
      </Section>

      <Section eyebrow="Plateforme" title="Bientôt disponible">
        <div className="grid gap-4 md:grid-cols-2">
          {EMPTY.map(([t, m]) => (
            <div key={t} className="card"><h3 className="text-xl text-gold-light">{t}</h3><p className="placeholder-note mt-3">{m}</p></div>
          ))}
        </div>
      </Section>
    </main>
  );
}
