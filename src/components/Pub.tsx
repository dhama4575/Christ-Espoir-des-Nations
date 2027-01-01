import { supabaseServer } from "@/lib/supabase-server";

type Value = { image_path?: string; title?: string; link?: string } | null;

export default async function Pub() {
  const sb = supabaseServer();
  const { data } = await sb.from("site_settings").select("value").eq("key", "publicite").maybeSingle();
  const v = (data?.value ?? null) as Value;
  if (!v?.image_path) return null;
  const src = sb.storage.from("media").getPublicUrl(v.image_path).data.publicUrl;
  const card = (
    <div className="mx-4 mt-6 overflow-hidden rounded-3xl bg-white shadow-lg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={v.title ?? "Publicité"} loading="lazy" className="w-full" />
      <p className="px-4 py-3 text-xs text-[#6b6480]">Publicité{v.title ? " · " + v.title : ""}</p>
    </div>
  );
  return v.link ? <a href={v.link} target="_blank" rel="noopener noreferrer" className="block">{card}</a> : card;
}
