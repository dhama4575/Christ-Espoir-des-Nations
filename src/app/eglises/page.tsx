import { CHURCHES } from "@/lib/site";

export const metadata = { title: "Églises · CEN" };

const TBD = <span className="italic text-ivory/50">À compléter</span>;

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-16">
      <h1 className="mb-2 text-4xl text-gold-light">Nos églises</h1>
      <p className="mb-10 text-ivory/70">Quatre églises et trois annexes, selon l'organisation communiquée.</p>
      <div className="grid gap-5 md:grid-cols-2">
        {CHURCHES.map((c) => (
          <article key={c.slug} id={c.slug} className="card">
            <p className="eyebrow">{c.status}</p>
            <h2 className="mt-2 text-2xl text-gold-light">{c.name}</h2>
            <dl className="mt-4 space-y-1 text-sm">
              <div><dt className="inline text-ivory/60">Responsable : </dt><dd className="inline">{c.leader ?? TBD}</dd></div>
              <div><dt className="inline text-ivory/60">Adresse : </dt><dd className="inline">{c.address ?? TBD}</dd></div>
              <div><dt className="inline text-ivory/60">Contact : </dt><dd className="inline">{c.phone ?? TBD}</dd></div>
              <div><dt className="inline text-ivory/60">Horaires des cultes : </dt><dd className="inline">{c.hours ?? TBD}</dd></div>
            </dl>
          </article>
        ))}
      </div>
    </main>
  );
}
