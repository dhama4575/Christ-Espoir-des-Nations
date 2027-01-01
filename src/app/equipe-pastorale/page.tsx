import Link from "next/link";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 30;
export const metadata = { title: "Équipe pastorale · CEN" };

type ChurchRef = { name: string; slug: string; status: string };
type Row = {
  slot: string; full_name: string | null; function_title: string | null; phone: string | null; whatsapp: string | null;
  photo_path: string | null; available: boolean | null; available_until: string | null; availability_note: string | null;
  churches: ChurchRef | ChurchRef[] | null;
};

const ORDER_STATUS: Record<string, number> = { mother: 0, local: 1, annex: 2 };
const SLOT_ORDER = ["principal", "adjoint", "pasteur_1", "pasteur_2", "pasteur_3"];
const SLOT_LABEL: Record<string, string> = {
  principal: "Pasteur principal", adjoint: "Pasteure assistante", pasteur_1: "Pasteur", pasteur_2: "Pasteur", pasteur_3: "Pasteur",
};

function waLink(n: string | null): string | null {
  const d = (n ?? "").replace(/\D/g, "");
  return d ? `https://wa.me/${d}` : null;
}
function photoUrl(path: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return path && base ? `${base}/storage/v1/object/public/media/${path}` : null;
}
function initials(name: string): string {
  return name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

export default async function Page() {
  let rows: Row[] = [];
  let failed = false;
  try {
    const { data, error } = await supabaseServer()
      .from("church_pastors")
      .select("slot,full_name,function_title,phone,whatsapp,photo_path,available,available_until,availability_note,churches(name,slug,status)");
    if (error) failed = true;
    else rows = ((data ?? []) as unknown as Row[]).filter((r) => r.full_name);
  } catch {
    failed = true;
  }

  const groups = new Map<string, { church: ChurchRef; pastors: Row[] }>();
  for (const r of rows) {
    const c = Array.isArray(r.churches) ? r.churches[0] : r.churches;
    if (!c) continue;
    if (!groups.has(c.slug)) groups.set(c.slug, { church: c, pastors: [] });
    groups.get(c.slug)!.pastors.push(r);
  }
  const list = [...groups.values()].sort((a, b) => (ORDER_STATUS[a.church.status] ?? 9) - (ORDER_STATUS[b.church.status] ?? 9));
  list.forEach((g) => g.pastors.sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot)));

  return (
    <main className="mx-auto max-w-6xl px-5 py-16">
      <p className="eyebrow">Ceux qui vous accompagnent</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">Équipe pastorale</h1>
      <p className="mb-10 max-w-2xl text-ivory/70">Les pasteurs de chaque église. Vous pouvez les contacter lorsqu'ils sont indiqués comme disponibles.</p>
      {failed && <p className="placeholder-note mb-8">Impossible de charger l'équipe pour le moment.</p>}
      {!failed && list.length === 0 && <p className="placeholder-note">Les équipes pastorales seront présentées ici dès qu'elles seront renseignées.</p>}

      <div className="space-y-14">
        {list.map((g) => (
          <section key={g.church.slug}>
            <h2 className="mb-6 text-3xl text-gold-light">{g.church.name}</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {g.pastors.map((p) => {
                const img = photoUrl(p.photo_path);
                const pw = waLink(p.whatsapp);
                const ok = p.available === true && (!p.available_until || new Date(p.available_until).getTime() > Date.now());
                return (
                  <article key={p.slot} className="card text-center">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt={p.full_name ?? ""} loading="lazy" className="mx-auto h-28 w-28 rounded-full border-2 border-gold object-cover" />
                    ) : (
                      <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-full border-2 border-gold bg-bordeaux font-display text-3xl text-white">
                        {initials(p.full_name ?? "")}
                      </div>
                    )}
                    <h3 className="mt-4 text-xl text-gold-light">{p.full_name}</h3>
                    <p className="text-sm text-ivory/70">{p.function_title || SLOT_LABEL[p.slot] || "Pasteur"}</p>
                    <p className={"mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold " + (ok ? "bg-[#F6EFD3] text-gold-dark" : "bg-ink-soft text-ivory/60")}>
                      {ok ? "● Disponible" : "Non disponible actuellement"}
                    </p>
                    {p.availability_note && <p className="mt-2 text-sm text-ivory/70">{p.availability_note}</p>}
                    {ok && (p.phone || pw) && (
                      <div className="mt-4 flex flex-wrap justify-center gap-2">
                        {p.phone && <a href={`tel:${p.phone.replace(/\s/g, "")}`} className="btn-outline px-4 py-2 text-xs">Appeler</a>}
                        {pw && <a href={pw} target="_blank" rel="noopener noreferrer" className="btn-gold px-4 py-2 text-xs">WhatsApp</a>}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
            <div className="mt-5"><Link href={`/eglises/${g.church.slug}`} className="text-sm font-semibold text-bordeaux">Voir la page de l'église →</Link></div>
          </section>
        ))}
      </div>
    </main>
  );
}
