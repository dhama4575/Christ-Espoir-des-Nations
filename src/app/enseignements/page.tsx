import { TEACHINGS } from "@/lib/content";

export const metadata = { title: "Enseignements · CEN" };

export default function Page() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Enseignements</p>
      <h1 className="mt-2 mb-10 text-4xl text-gold-light">Enseignements et prières</h1>
      {TEACHINGS.map((t) => (
        <article key={t.slug} id={t.slug} className="card mb-8">
          <p className="eyebrow">{t.day}</p>
          <h2 className="mt-2 mb-6 text-2xl text-gold-light md:text-3xl">{t.title}</h2>
          <div className="space-y-4 text-lg leading-relaxed">
            {t.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          <div className="mt-8 rounded-2xl border border-gold/40 bg-bordeaux/40 p-6">
            <p className="font-display text-xl text-gold-light">{t.declarationTitle}</p>
            <div className="mt-4 space-y-3 text-lg leading-relaxed">
              {t.declaration.map((d, i) => <p key={i}>{d}</p>)}
            </div>
            <p className="mt-6 text-center font-display text-xl text-gold-light">{t.amen}</p>
          </div>
        </article>
      ))}
    </main>
  );
}
