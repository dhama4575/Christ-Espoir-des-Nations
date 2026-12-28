import type { MetadataRoute } from "next";
import { supabaseServer } from "@/lib/supabase-server";

const SITE = "https://christ-espoir-des-nations.vercel.app";
export const revalidate = 3600;

const ROUTES = [
  "", "/ministere", "/eveche", "/eglises", "/equipe-pastorale", "/actualites", "/predications",
  "/enseignements", "/music", "/direct", "/evenements", "/galerie", "/secretariat", "/dons",
  "/contact", "/themes", "/organisation", "/declaration-de-foi", "/inscription",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const list: MetadataRoute.Sitemap = ROUTES.map((r) => ({
    url: `${SITE}${r}`,
    lastModified: now,
    changeFrequency: r === "" || r === "/actualites" || r === "/direct" ? "daily" : "weekly",
    priority: r === "" ? 1 : 0.7,
  }));
  try {
    const { data } = await supabaseServer().from("churches").select("slug");
    for (const c of (data ?? []) as { slug: string }[]) {
      list.push({ url: `${SITE}/eglises/${c.slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
    }
  } catch {
    /* le plan du site reste valable sans les églises */
  }
  return list;
}
