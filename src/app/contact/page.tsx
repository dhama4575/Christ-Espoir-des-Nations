import ContactForm from "@/components/ContactForm";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 60;
export const metadata = { title: "Contact · CEN" };

type Contact = { presentation?: string; whatsapp?: string; phone?: string; email?: string };
type Church = { id: string; slug: string; name: string; phone: string | null; whatsapp: string | null; email: string | null };

function waLink(n?: string | null): string | null {
  const d = (n ?? "").replace(/\D/g, "");
  return d ? `https://wa.me/${d}` : null;
}

export default async function Page() {
  let contact: Contact = {};
  let churches: Church[] = [];
  try {
    const sb = supabaseServer();
    const [s, c] = await Promise.all([
      sb.from("site_settings").select("value").eq("key", "secretariat").maybeSingle(),
      sb.from("churches").select("id,slug,name,phone,whatsapp,email").order("name"),
    ]);
    contact = ((s.data as { value: Contact } | null)?.value ?? {}) as Contact;
    churches = (c.data ?? []) as Church[];
  } catch {
    /* on affiche la page sans les coordonnées */
  }
  const wa = waLink(contact.whatsapp);

  return (
    <main className="mx-auto max-w-5xl px-5 py-16">
      <p className="eyebrow">Nous écrire</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Contact</h1>
      <p className="mb-10 max-w-2xl text-ivory/70">Une question, une demande de prière, une information ? Écrivez-nous.</p>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-2xl text-gold-light">Envoyer un message</h2>
          <ContactForm churches={churches.map((c) => ({ id: c.id, name: c.name }))} />
        </section>

        <section className="space-y-6">
          <div>
            <h2 className="mb-4 text-2xl text-gold-light">Secrétariat de l'Évêché</h2>
            <div className="card space-y-2">
              {contact.phone || contact.email || wa ? (
                <>
                  {contact.phone && <p><span className="text-ivory/60">Téléphone : </span>{contact.phone}</p>}
                  {contact.email && <p><span className="text-ivory/60">E-mail : </span>{contact.email}</p>}
                  {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-gold mt-2">WhatsApp</a>}
                </>
              ) : (
                <p className="placeholder-note">Coordonnées du secrétariat à compléter.</p>
              )}
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-2xl text-gold-light">Nos églises</h2>
            <div className="space-y-3">
              {churches.map((c) => {
                const w = waLink(c.whatsapp);
                return (
                  <div key={c.id} className="card">
                    <p className="text-lg text-gold-light">{c.name}</p>
                    <p className="mt-1 text-sm text-ivory/70">
                      {c.phone ?? ""}{c.phone && c.email ? " · " : ""}{c.email ?? ""}
                      {!c.phone && !c.email ? "Coordonnées à compléter." : ""}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {w && <a href={w} target="_blank" rel="noopener noreferrer" className="btn-gold px-4 py-2 text-xs">WhatsApp</a>}
                      <a href={`/eglises/${c.slug}`} className="btn-outline px-4 py-2 text-xs">Voir la page</a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
