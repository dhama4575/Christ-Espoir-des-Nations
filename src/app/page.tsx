import Image from "next/image";
import Link from "next/link";
import Section from "@/components/Section";
import Reveal from "@/components/Reveal";
import HeroVideo from "@/components/HeroVideo";
import { MINISTRY, CHURCHES } from "@/lib/site";
import { PHOTO_GROUPS } from "@/lib/content";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 30;

type Live = { id: string; title: string; kind: string; starts_at: string; is_live: boolean };
type News = { id: string; title: string; body: string | null; published_at: string | null };
type Sermon = { id: string; title: string; preacher: string | null; preached_on: string | null; youtube_video_id: string | null };
type Gallery = { id: string; caption: string | null; category: string; storage_path: string; hidden: boolean; source_file: string | null };

const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const media = (p: string) => (p.startsWith("/") ? p : `${base}/storage/v1/object/public/media/${p}`);
const jour = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const dt = (iso: string) => new Date(iso).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

async function loadHome() {
  const sb = supabaseServer();
  const safe = async <T,>(f: () => PromiseLike<{ data: T | null }>, fallback: T): Promise<T> => {
    try { const r = await f(); return r.data ?? fallback; } catch { return fallback; }
  };
  const [meetings, news, sermons, gallery, hero] = await Promise.all([
    safe(() => sb.from("online_meetings").select("id,title,kind,starts_at,is_live").eq("visibility", "public").order("starts_at", { ascending: false }).limit(20), [] as Live[]),
    safe(() => sb.from("announcements").select("id,title,body,published_at").is("church_id", null).eq("visibility", "public").eq("category", "annonce").order("published_at", { ascending: false }).limit(3), [] as News[]),
    safe(() => sb.from("sermons").select("id,title,preacher,preached_on,youtube_video_id").eq("visibility", "public").order("preached_on", { ascending: false, nullsFirst: false }).limit(3), [] as Sermon[]),
    safe(() => s
