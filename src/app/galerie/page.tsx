import Image from "next/image";
import { PHOTO_GROUPS } from "@/lib/content";

export const metadata = { title: "Galerie · CEN" };

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-16">
      <p className="eyebrow">Médias</p>
      <h1 className="mt-2 mb-10 text-4xl text-gold-light">Galerie</h1>
      {PHOTO_GROUPS.map((g) => (
        <section key={g.title} className="mb-14">
          <h2 className="mb-6 text-2xl text-gold-light">{g.title}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {g.photos.map((p) => (
              <figure key={p.file} className="card overflow-hidden p-0">
                <Image
                  src={`/galerie/${p.file}`}
                  alt={p.alt}
                  width={p.w}
                  height={p.h}
                  sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                  className="h-auto w-full"
                />
                <figcaption className="p-4 text-sm text-ivory/80">{p.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
