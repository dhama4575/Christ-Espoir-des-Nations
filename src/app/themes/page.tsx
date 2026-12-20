import { supabaseServer } from "@/lib/supabase-server";
import { THEMES } from "@/lib/site";

export const revalidate = 60;
export const metadata = { title: "Nos thèmes prophétiques · CEN" };

type Theme = { id: string; title: string; period: string | null; description: string | null; cover_path: string | null; is_current: boolean };

function imgUrl(path: string | null, current: boolean): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (path && base) return `${base}/storage/v1/object/public/media/${path}`;
  return current ? "/themes/sacerdoce-royaute-2027-2029.jpeg" : null;
}

async function load(): Promise<Theme[]> {
  try {
    const { data, error } = await supabaseServer()
      .from("themes").select("id,title,period,description,cover_path,is_current")
      .order("is_current", { ascending: false }).order("created_at", { ascending: false });
    if (!error && data && data.length > 0) return data as Theme[];
  } catch {
    /* repli sur la liste de base */
  }
  return THEMES.map((t, i) => ({ id: String(i), title: t.title, period: t.period, description: null, cover_path: null, is_current: t.current }));
}

export default async function Page() {
  const themes = await load();
  const current = themes.find((t) => t.is_current);
  const past = themes.filter((t) => !t.is_current);
  const curImg = current ? imgUrl(current.cover_path, true) : null;

  return (
    <main className="mx-auto max-w-5xl px-5 py-16">
      <p className="eyebrow">Notre vision prophétique</p>
      <h1 className="mt-2 mb-10 text-4xl text-gold-light">Nos thèmes prophétiques</h1>

      {current && (
        <article className="card overflow-hidden p-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {curImg && <img src={curImg} alt={current.title} className="w-full" />}
          <div className="p-6">
            <p className="eyebrow">Thème actuel</p>
            <h2 className="mt-2 text-3xl text-gold-light">{current.title}{current.period ? ` (${current.period})` : ""}</h2>
            {current.description && <p className="mt-4 whitespace-pre-line text-lg leading-relaxed">{current.description}</p>}
          </div>
        </article>
      )}

      <h2 className="mb-4 mt-14 text-2xl text-gold-light">Thèmes précédents</h2>
      {past.length === 0 && <p className="placeholder-note">Aucun thème précédent enregistré.</p>}
      <div className="grid gap-5 md:grid-cols-2">
        {past.map((t) => {
          const img = imgUrl(t.cover_path, false);
          return (
            <article key={t.id} className="card overflow-hidden p-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {img && <img src={img} alt={t.title} loading="lazy" className="w-full" />}
              <div className="p-5">
                <h3 className="text-xl text-gold-light">{t.title}{t.period ? ` (${t.period})` : ""}</h3>
                {t.description ? <p className="mt-2 whitespace-pre-line leading-relaxed">{t.description}</p> : <p className="placeholder-note mt-3">Période et visuel à compléter par la direction.</p>}
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
