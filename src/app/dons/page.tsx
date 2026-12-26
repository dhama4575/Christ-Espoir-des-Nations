import Link from "next/link";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 60;
export const metadata = { title: "Dons et offrandes · CEN" };

type Method = { label: string; details: string };
type Giving = { intro?: string; methods?: Method[] };
type Campaign = { id: string; title: string; description: string | null };

const KINDS = [
  { t: "Dîmes", d: "Honorer Dieu par la dîme." },
  { t: "Offrandes", d: "Les offrandes du culte." },
  { t: "Dons libres", d: "Un don selon votre cœur." },
  { t: "Soutien aux projets", d: "Soutenir les projets du ministère." },
  { t: "Événements", d: "Contribuer aux événements et conférences." },
];

export default async function Page() {
  let giving: Giving = {};
  let campaigns: Campaign[] = [];
  try {
    const sb = supabaseServer();
    const [s, c] = await Promise.all([
      sb.from("site_settings").select("value").eq("key", "giving").maybeSingle(),
      sb.from("donation_campaigns").select("id,title,description").eq("is_active", true).order("created_at", { ascending: false }),
    ]);
    giving = ((s.data as { value: Giving } | null)?.value ?? {}) as Giving;
    campaigns = (c.data ?? []) as Campaign[];
  } catch {
    /* page affichée sans les détails */
  }
  const methods = (giving.methods ?? []).filter((m) => m.label && m.details);

  return (
    <main className="mx-auto max-w-4xl px-5 py-16">
      <p className="eyebrow">Soutenir le ministère</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Dons et offrandes</h1>
      <p className="mb-10 max-w-2xl text-ivory/70">{giving.intro || "Merci de soutenir l'œuvre de Dieu au sein du ministère Christ Espoir des Nations."}</p>

      <section className="mb-12">
        <h2 className="mb-5 text-2xl text-gold-light">Comment donner</h2>
        {methods.length === 0 ? (
          <p className="placeholder-note">Les modalités de don seront communiquées prochainement par le ministère. Le paiement en ligne n'est pas encore ouvert.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {methods.map((m, i) => (
              <div key={i} className="card border-t-4 border-t-gold">
                <h3 className="text-xl text-gold-light">{m.label}</h3>
                <p className="mt-2 whitespace-pre-line">{m.details}</p>
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 text-xs text-ivory/60">Vérifiez toujours ces informations auprès de votre église avant d'envoyer un don.</p>
      </section>

      <section className="mb-12">
        <h2 className="mb-5 text-2xl text-gold-light">Pour quoi donner</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {KINDS.map((k) => (
            <div key={k.t} className="card">
              <h3 className="text-lg text-gold-light">{k.t}</h3>
              <p className="mt-1 text-sm text-ivory/70">{k.d}</p>
            </div>
          ))}
        </div>
      </section>

      {campaigns.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-5 text-2xl text-gold-light">Projets à soutenir</h2>
          <div className="space-y-4">
            {campaigns.map((c) => (
              <div key={c.id} className="card">
                <h3 className="text-xl text-gold-light">{c.title}</h3>
                {c.description && <p className="mt-2 whitespace-pre-line leading-relaxed">{c.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      <Link href="/contact" className="btn-outline">Une question sur les dons ? Écrivez-nous</Link>
    </main>
  );
}
