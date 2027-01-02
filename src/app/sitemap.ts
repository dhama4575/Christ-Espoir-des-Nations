import type { MetadataRoute } from "next";
import { supabaseServer } from "@/lib/supabase-server";

const SITE = "https://christ-espoir-des-nations.vercel.app";
export const revalidate = 3600;

const ROUTES = [
  "", "/ministere", "/eveche", "/eglises", "/equipe-pastorale", "/actualites", "/predications",
  "/enseignements", "/music", "/direct", "/evenements", "/calendrier", "/galerie", "/secretariat", "/dons",
  "/contact", "/priere", "/temoignages", "/themes", "/organisation", "/declaration-de-foi", "/inscription",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const page = (path: string, priority = 0.7): MetadataRoute.Sitemap[number] => ({
    url: `${SITE}${path}`, lastModified: now, changeFrequency: "weekly", priority,
  });
  const list = ROUTES.map((r) => page(r, r === "" ? 1 : 0.7));
  try {
    const sb = supabaseServer();
    const [churches, sermons, tracks] = await Promise.all([
      sb.from("churches").select("slug"),
      sb.from("sermons").select("id").eq("visibility", "public"),
      sb.from("tracks").select("id").eq("is_published", true),
    ]);
    for (const c of (churches.data ?? []) as { slug: string }[]) list.push(page(`/eglises/${c.slug}`, 0.8));
    for (const s of (sermons.data ?? []) as { id: string }[]) list.push(page(`/predications/${s.id}`));
    for (const t of (tracks.data ?? []) as { id: string }[]) list.push(page(`/music/${t.id}`));
  } catch {
    /* le plan du site reste valable sans les listes */
  }
  return list;
}
