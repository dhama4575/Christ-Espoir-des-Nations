import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 30;
export const metadata = { title: "Secrétariat de l'Évêché · CEN" };

type Item = { id: string; title: string; body: string | null; category: string; published_at: string | null };
type Contact = { presentation?: string; whatsapp?: string; phone?: string; email?: string };

const GROUPS: { key: string; title: string }[] = [
  { key: "communique", title: "Communiqués de l'Évêque" },
  { key: "convocation", title: "Convocations" },
  { key: "programme", title: "Programmes officiels" },
];

function waLink(n?: string): string | null {
  const d = (n ?? "").replace(/\D/g, "");
  return d ? `https://wa.me/${d}` : null;
}

export default async function Page() {
  const sb = supabaseServer();
  let items: Item[] = [];
  let contact: Contact = {};
  let failed = false;
  try {
    const [a, s] = await Promise.all([
      sb.from("announcements").select("id,title,body,category,published_at")
        .is("church_id", null).eq("visibility", "public")
        .in("category", ["communique", "convocation", "programme"])
        .order("published_at", { ascending: false }).limit(60),
      sb.from("site_settings").select("value").eq("key", "secretariat").maybeSingle(),
    ]);
    if (a.error) failed = true;
    else items = (a.data ?? []) as Item[];
    contact = ((s.data as { value: Contact } | null)?.value ?? {}) as Contact;
  } catch {
    failed = true;
  }
  const wa = waLink(contact.whatsapp);
  const hasContact = Boolean(wa || contact.phone || contact.email);

  return (
    <main>
      <section className="bg-bordeaux-dark text-white">
        <div className="mx-auto max-w-4xl px-5 py-16 text-center md:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#F0D77A]">L'Évêché</p>
          <h1 className="mt-4 text-4xl font-semibold md:text-6xl">Secrétariat de l'Évêché</h1>
          <div className="mx-auto mt-6 h-px w-24 bg-[#D4AF37]" />
          {contact.presentation && <p className="mx-auto mt-6 max-w-2xl text-lg text-white/90">{contact.presentation}</p>}
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer"
              className="mt-8 inline-flex items-center justify-center rounded-full bg-gradient-to-b from-[#F0D77A] to-[#D4AF37] px-7 py-3 text-sm font-semibold uppercase tracking-widest text-bordeaux-dark shadow-glow transition hover:brightness-105">
              Écrire au secrétariat sur WhatsApp
            </a>
          )}
        </div>
        <div className="h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
      </section>

      <div className="mx-auto max-w-4xl space-y-14 px-5 py-14">
        <section>
          <p className="eyebrow">Contact</p>
          <h2 className="mt-2 mb-6 text-3xl text-gold-light">Nous joindre</h2>
          {hasContact ? (
            <div className="card">
              <dl className="space-y-1">
                {contact.phone && <div><dt className="inline text-ivory/60">Téléphone : </dt><dd className="inline">{contact.phone}</dd></div>}
                {contact.email && <div><dt className="inline text-ivory/60">E-mail : </dt><dd className="inline">{contact.email}</dd></div>}
                {wa && <div><dt className="inline text-ivory/60">WhatsApp : </dt><dd className="inline">{contact.whatsapp}</dd></div>}
              </dl>
            </div>
          ) : (
            <p className="placeholder-note">Coordonnées du secrétariat à compléter.</p>
          )}
        </section>

        {failed && <p className="placeholder-note">Impossible de charger les publications pour le moment.</p>}

        {GROUPS.map((g) => {
          const list = items.filter((x) => x.category === g.key);
          return (
            <section key={g.key}>
              <p className="eyebrow">Publications officielles</p>
              <h2 className="mt-2 mb-6 text-3xl text-gold-light">{g.title}</h2>
              {list.length === 0 && <p className="placeholder-note">Aucune publication pour le moment.</p>}
              <div className="space-y-5">
                {list.map((a) => (
                  <article key={a.id} className="card">
                    {a.published_at && (
                      <p className="eyebrow">{new Date(a.published_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p>
                    )}
                    <h3 className="mt-2 text-xl text-gold-light">{a.title}</h3>
                    {a.body && <p className="mt-2 whitespace-pre-line leading-relaxed">{a.body}</p>}
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
