import Image from "next/image";
import { THEMES } from "@/lib/site";

export const metadata = { title: "Nos thèmes prophétiques · CEN" };

export default function Page() {
  const current = THEMES.find((t) => t.current)!;
  const past = THEMES.filter((t) => !t.current);
  return (
    <main className="mx-auto max-w-6xl px-5 py-16">
      <h1 className="mb-10 text-4xl text-gold-light">Nos thèmes prophétiques</h1>
      <div className="card overflow-hidden p-0">
        {current.image && (
          <Image src={current.image} alt={current.title} width={1080} height={710} className="w-full" />
        )}
        <div className="p-6">
          <p className="eyebrow">Thème actuel</p>
          <h2 className="mt-2 text-3xl text-gold-light">
            {current.title} ({current.period})
          </h2>
        </div>
      </div>
      <h2 className="mt-14 mb-4 text-2xl text-gold-light">Thèmes précédents</h2>
      {past.map((t) => (
        <div key={t.title} className="card">
          <h3 className="text-xl text-gold-light">{t.title}</h3>
          <p className="placeholder-note mt-3">Période et visuel à compléter par la direction.</p>
        </div>
      ))}
    </main>
  );
}
