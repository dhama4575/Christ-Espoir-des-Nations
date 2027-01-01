import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 30;
export const dynamicParams = true;

type Church = {
  id: string; slug: string; name: string; status: string;
  address: string | null; phone: string | null; email: string | null; whatsapp: string | null;
  description: string | null; pastor_message: string | null; service_hours: unknown;
};
type Pastor = {
  slot: string; full_name: string | null; function_title: string | null;
  phone: string | null; whatsapp: string | null; photo_path: string | null;
  available: boolean | null; available_until: string | null; availability_note: string | null;
};
type News = { id: string; title: string; body: string | null; published_at: string | null };
type Ev = { id: string; title: string; category: string; description: string | null; starts_at: string; location: string | null };
type Media = { id: string; kind: string; title: string | null; storage_path: string | null; youtube_id: string | null };
type Props = { params: Promise<{ slug: string }> | { slug: string } };

const CATS: Record<string, string> = {
  evenement: "Événement", culte: "Culte", priere: "Programme de prière",
  chorale: "Chorale", femmes: "Activités des femmes", jeunes: "Activités des jeunes",
};
const STATUS: Record<string, string> = { mother: "Église mère", local: "Église locale", annex: "Annexe" };
const SLOT_ORDER = ["principal", "adjoint", "pasteur_1", "pasteur_2", "pasteur_3"];
const SLOT_LABEL: Record<string, string> = {
  principal: "Pasteur principal", adjoint: "Pasteure assistante",
  pasteur_1: "Pasteur", pasteur_2: "Pasteur", pasteur_3: "Pasteur",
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

export async function generateStaticParams() {
  try {
    const { data } = await supabaseServer().from("churches").select("slug");
    return ((data ?? []) as { slug: string }[]).map((c) => ({ slug: c.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  try {
    const { data } = await supabaseServer().from("churches").select("name").eq("slug", slug).maybeSingle();
    if (data) return { title: `${(data as { name: string }).name} · CEN` };
  } catch {
    /* titre par défaut */
  }
  return { title: "Église · CEN" };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const sb = supabaseServer();

  let church: Church | null = null;
  try {
    const { data } = await sb
      .from("churches")
      .select("id,slug,name,status,address,phone,email,whatsapp,description,pastor_message,service_hours")
      .eq("slug", slug)
      .maybeSingle();
    church = (data as Church | null) ?? null;
  } catch {
    church = null;
  }
  if (!church) notFound();
  const c = church;

  const since = new Date(Date.now() - 6 * 3600 * 1000).toISOString();
  const [p, n, ev, md] = await Promise.all([
    sb.from("church_pastors").select("slot,full_name,function_title,phone,whatsapp,photo_path,available,available_until,availability_note").eq("church_id", c.id),
    sb.from("announcements").select("id,title,body,published_at").eq("church_id", c.id)
      .order("published_at", { ascending: false }).limit(5),
    sb.from("events").select("id,title,category,description,starts_at,location").eq("church_id", c.id)
      .gte("starts_at", since).order("starts_at", { ascending: true }).limit(6),
    sb.from("church_media").select("id,kind,title,storage_path,youtube_id").eq("church_id", c.id)
      .order("created_at", { ascending: false }).limit(24),
  ]);
  const pastors = ((p.data ?? []) as Pastor[]).filter((x) => x.full_name);
  pastors.sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
  const news = (n.data ?? []) as News[];
  const events = (ev.data ?? []) as Ev[];
  const media = (md.data ?? []) as Media[];

  const church2 = c;
  const hours = Array.isArray(church2.service_hours) ? (church2.service_hours as string[]) : [];
  const principal = pastors.find((x) => x.slot === "principal");
  const wa = waLink(church2.whatsapp);
  const photos = media.filter((m) => m.kind === "photo");
  const videos = media.filter((m) => m.kind === "video").slice(0, 3);

  return (
    <main>
      <section className="bg-bordeaux-dark text-white">
        <div className="mx-auto max-w-5xl px-5 py-16 text-center md:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#F0D77A]">{STATUS[church2.status] ?? church2.status}</p>
          <h1 className="mt-4 text-4xl font-semibold md:text-6xl">{church2.name}</h1>
          <div className="mx-auto mt-6 h-px w-24 bg-[#D4AF37]" />
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer"
              className="mt-8 inline-flex items-center justify-center rounded-full bg-gradient-to-b from-[#F0D77A] to-[#D4AF37] px-7 py-3 text-sm font-semibold uppercase tracking-widest text-bordeaux-dark shadow-glow transition hover:brightness-105">
              Écrire sur WhatsApp
            </a>
          )}
        </div>
        <div className="h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
      </section>

      <div className="mx-auto max-w-5xl space-y-14 px-5 py-14">
        {church2.description && (
          <section>
            <p className="eyebrow">Présentation</p>
            <h2 className="mt-2 mb-5 text-3xl text-gold-light">Notre église</h2>
            <p className="whitespace-pre-line text-lg leading-relaxed">{church2.description}</p>
          </section>
        )}

        {church2.pastor_message && (
          <section className="rounded-2xl bg-bordeaux p-8 text-white shadow-glow">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#F0D77A]">Mot du pasteur principal</p>
            <p className="mt-4 whitespace-pre-line text-lg italic leading-relaxed">{church2.pastor_message}</p>
            {principal?.full_name && <p className="mt-5 font-display text-lg text-[#F0D77A]">{principal.full_name}</p>}
          </section>
        )}

        {pastors.length > 0 && (
          <section>
            <p className="eyebrow">Équipe</p>
            <h2 className="mt-2 mb-6 text-3xl text-gold-light">Notre équipe pastorale</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {pastors.map((p) => {
                const img = photoUrl(p.photo_path);
                const pw = waLink(p.whatsapp);
                const ok = p.available === true && (!p.available_until || new Date(p.available_until).getTime() > Date.now());
                return (
                  <article key={p.slot} className="card text-center">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt={p.full_name ?? ""} className="mx-auto h-28 w-28 rounded-full border-2 border-gold object-cover" />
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
                    {ok ? (
                      <div className="mt-4 flex flex-wrap justify-center gap-2">
                        {p.phone && <a href={`tel:${p.phone.replace(/\s/g, "")}`} className="btn-outline px-4 py-2 text-xs">Appeler</a>}
                        {pw && <a href={pw} target="_blank" rel="noopener noreferrer" className="btn-gold px-4 py-2 text-xs">WhatsApp</a>}
                      </div>
                    ) : (p.phone || pw) ? (
                      <p className="mt-4 text-xs italic text-ivory/60">Vous pourrez le contacter lorsqu'il sera disponible.</p>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <section>
          <p className="eyebrow">Informations</p>
          <h2 className="mt-2 mb-6 text-3xl text-gold-light">Horaires et contact</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="card">
              <h3 className="text-xl text-gold-light">Horaires des cultes</h3>
              {hours.length > 0 ? (
                <ul className="mt-3 space-y-1">{hours.map((h, i) => <li key={i}>{h}</li>)}</ul>
              ) : (
                <p className="placeholder-note mt-3">Horaires à compléter.</p>
              )}
            </div>
            <div className="card">
              <h3 className="text-xl text-gold-light">Contact</h3>
              <dl className="mt-3 space-y-1 text-sm">
                <div><dt className="inline text-ivory/60">Adresse : </dt><dd className="inline">{church2.address ?? "À compléter"}</dd></div>
                <div><dt className="inline text-ivory/60">Téléphone : </dt><dd className="inline">{church2.phone ?? "À compléter"}</dd></div>
                <div><dt className="inline text-ivory/60">E-mail : </dt><dd className="inline">{church2.email ?? "À compléter"}</dd></div>
              </dl>
            </div>
          </div>
        </section>

        {events.length > 0 && (
          <section>
            <p className="eyebrow">Calendrier</p>
            <h2 className="mt-2 mb-6 text-3xl text-gold-light">Prochains programmes</h2>
            <div className="space-y-4">
              {events.map((x) => (
                <article key={x.id} className="card">
                  <p className="eyebrow">{CATS[x.category] ?? x.category}</p>
                  <h3 className="mt-2 text-xl text-gold-light">{x.title}</h3>
                  <p className="mt-1 text-sm text-ivory/70">
                    {new Date(x.starts_at).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
                    {x.location ? " · " + x.location : ""}
                  </p>
                  {x.description && <p className="mt-2 whitespace-pre-line leading-relaxed">{x.description}</p>}
                </article>
              ))}
            </div>
          </section>
        )}

        {photos.length > 0 && (
          <section>
            <p className="eyebrow">Galerie</p>
            <h2 className="mt-2 mb-6 text-3xl text-gold-light">Photos</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {photos.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} src={photoUrl(p.storage_path) ?? ""} alt={p.title ?? "Photo de l'église"} loading="lazy" className="h-44 w-full rounded-xl object-cover shadow-glow" />
              ))}
            </div>
          </section>
        )}

        {videos.length > 0 && (
          <section>
            <p className="eyebrow">Vidéos</p>
            <h2 className="mt-2 mb-6 text-3xl text-gold-light">À regarder</h2>
            <div className="grid gap-5 md:grid-cols-2">
              {videos.map((v) => (
                <div key={v.id} className="card overflow-hidden p-0">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${v.youtube_id}`}
                    title={v.title ?? "Vidéo"} loading="lazy" allowFullScreen
                    className="aspect-video w-full"
                  />
                  {v.title && <p className="p-4 text-sm">{v.title}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <p className="eyebrow">Actualités</p>
          <h2 className="mt-2 mb-6 text-3xl text-gold-light">Les nouvelles de l'église</h2>
          {news.length === 0 && <p className="placeholder-note">Aucune actualité publiée pour le moment.</p>}
          <div className="space-y-5">
            {news.map((a) => (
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

        <Link href="/eglises" className="btn-outline">Toutes les églises</Link>
      </div>
    </main>
  );
}
