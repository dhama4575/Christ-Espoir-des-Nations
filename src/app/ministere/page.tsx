import Link from "next/link";
import { MINISTRY } from "@/lib/site";

export const metadata = { title: "Le ministère · CEN" };

const LINKS = [
  { href: "/themes", title: "Nos thèmes prophétiques", text: "Le thème actuel et ceux des années précédentes." },
  { href: "/organisation", title: "Organisation et responsables", text: "Les responsables des départements du ministère." },
  { href: "/declaration-de-foi", title: "Déclaration de foi", text: "Ce que nous croyons." },
  { href: "/eglises", title: "Nos églises", text: "L'église mère, les églises locales et les annexes." },
];

export default function Page() {
  return (
    <main>
      <section className="bg-bordeaux-dark text-white">
        <div className="mx-auto max-w-4xl px-5 py-16 text-center md:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#F0D77A]">Depuis {MINISTRY.founded}</p>
          <h1 className="mt-4 text-4xl font-semibold md:text-6xl">Le ministère</h1>
          <div className="mx-auto mt-6 h-px w-24 bg-[#D4AF37]" />
          <p className="mx-auto mt-6 max-w-2xl text-lg italic text-white/90">« {MINISTRY.slogan} »</p>
        </div>
        <div className="h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
      </section>

      <div className="mx-auto max-w-4xl space-y-14 px-5 py-14">
        <section>
          <p className="eyebrow">Notre histoire</p>
          <h2 className="mt-2 mb-5 text-3xl text-gold-light">{MINISTRY.name}</h2>
          <p className="text-lg leading-relaxed">{MINISTRY.history}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="card"><p className="eyebrow">Fondateur</p><p className="mt-2 text-xl text-gold-light">{MINISTRY.founder}</p></div>
            <div className="card"><p className="eyebrow">Directeur international</p><p className="mt-2 text-xl text-gold-light">{MINISTRY.director}</p></div>
          </div>
        </section>

        <section className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl bg-bordeaux p-8 text-white shadow-glow">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F0D77A]">Vision</p>
            <p className="mt-3 text-2xl">{MINISTRY.vision}</p>
          </div>
          <div className="rounded-2xl bg-bordeaux p-8 text-white shadow-glow">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F0D77A]">Mission</p>
            <p className="mt-3 text-2xl">{MINISTRY.mission}</p>
          </div>
        </section>

        <section>
          <p className="eyebrow">Découvrir</p>
          <h2 className="mt-2 mb-6 text-3xl text-gold-light">En savoir plus</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="card border-t-4 border-t-gold block transition hover:-translate-y-1">
                <h3 className="text-xl text-gold-light">{l.title}</h3>
                <p className="mt-2 text-sm text-ivory/70">{l.text}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
