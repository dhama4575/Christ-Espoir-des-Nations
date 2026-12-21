import { TEACHINGS } from "@/lib/content";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 60;
export const metadata = { title: "Enseignements · CEN" };

type Item = {
  id: string; day: string | null; title: string; paragraphs: string[];
  declarationTitle: string | null; declaration: string[]; amen: string | null;
};
type Row = {
  id: string; day_label: string | null; title: string; body: string;
  declaration_title: string | null; declaration: string | null; amen: string | null;
};

const paras = (s: string | null): string[] => (s ?? "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);

async function load(): Promise<Item[]> {
  try {
    const { data, error } = await supabaseServer().from("teachings")
      .select("id,day_label,title,body,declaration_title,declaration,amen")
      .eq("is_published", true).order("created_at", { ascending: false });
    if (!error && data && data.length > 0) {
      return (data as Row[]).map((r) => ({
        id: r.id, day: r.day_label, title: r.title, paragraphs: paras(r.body),
        declarationTitle: r.declaration_title, declaration: paras(r.declaration), amen: r.amen,
      }));
    }
  } catch {
    /* repli sur le contenu de base */
  }
  return TEACHINGS.map((t) => ({
    id: t.slug, day: t.day, title: t.title, paragraphs: t.paragraphs,
    declarationTitle: t.declarationTitle, declaration: t.declaration, amen: t.amen,
  }));
}

export default async function Page() {
  const items = await load();
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Enseignements</p>
      <h1 className="mt-2 mb-10 text-4xl text-gold-light">Enseignements et prières</h1>
      {items.length === 0 && <p className="placeholder-note">Aucun enseignement publié pour le moment.</p>}
      {items.map((t) => (
        <article key={t.id} id={t.id} className="card mb-8">
          {t.day && <p className="eyebrow">{t.day}</p>}
          <h2 className="mt-2 mb-6 text-2xl text-gold-light md:text-3xl">{t.title}</h2>
          <div className="space-y-4 text-lg leading-relaxed">
            {t.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
          {t.declaration.length > 0 && (
            <div className="mt-8 rounded-2xl border border-gold/40 bg-bordeaux/40 p-6">
              {t.declarationTitle && <p className="font-display text-xl text-gold-light">{t.declarationTitle}</p>}
              <div className="mt-4 space-y-3 text-lg leading-relaxed">
                {t.declaration.map((d, i) => <p key={i}>{d}</p>)}
              </div>
              {t.amen && <p className="mt-6 text-center font-display text-xl text-gold-light">{t.amen}</p>}
            </div>
          )}
        </article>
      ))}
    </main>
  );
}
