import { LEADERS } from "@/lib/site";

export const metadata = { title: "Organisation · CEN" };

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-16">
      <h1 className="mb-10 text-4xl text-gold-light">Organisation et responsables</h1>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {LEADERS.map((l) => (
          <div key={l.name} className="card text-center">
            <div className="mx-auto mb-4 h-20 w-20 rounded-full border border-gold/40 bg-bordeaux/40" aria-hidden />
            <h2 className="text-lg text-gold-light">{l.name}</h2>
            <p className="mt-1 text-sm text-ivory/70">{l.role}</p>
          </div>
        ))}
      </div>
      <p className="placeholder-note mt-10">Cette liste sera administrable depuis l'espace direction (phase 2).</p>
    </main>
  );
}
