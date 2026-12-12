import { FAITH } from "@/lib/site";

export const metadata = { title: "Déclaration de foi · CEN" };

export default function Page() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow text-center">Institution</p>
      <h1 className="mt-2 mb-10 text-center text-4xl text-gold-light">Déclaration de foi</h1>
      <div className="card space-y-5 text-lg leading-relaxed">
        {FAITH.map((p, i) => (
          <p key={i} className={i === FAITH.length - 1 ? "text-center font-display text-gold-light" : ""}>{p}</p>
        ))}
      </div>
    </main>
  );
}

