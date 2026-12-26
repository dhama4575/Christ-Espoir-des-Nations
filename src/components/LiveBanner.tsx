"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";

type Live = { id: string; title: string };

// Bandeau « En direct » : il apparaît sur tout le site quand un culte public est réellement en direct.
export default function LiveBanner() {
  const [live, setLive] = useState<Live | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    let stop = false;
    async function check() {
      if (document.visibilityState === "hidden") return;
      try {
        const { data } = await supabaseBrowser()
          .from("online_meetings")
          .select("id,title")
          .eq("is_live", true)
          .eq("visibility", "public")
          .order("starts_at", { ascending: false })
          .limit(1);
        if (!stop) setLive(((data ?? []) as Live[])[0] ?? null);
      } catch {
        /* silencieux : le bandeau n'apparaît simplement pas */
      }
    }
    void check();
    const t = setInterval(check, 60000);
    return () => { stop = true; clearInterval(t); };
  }, []);

  if (!live || pathname.startsWith(`/direct/${live.id}`)) return null;
  return (
    <Link href={`/direct/${live.id}`} className="block bg-bordeaux text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-5 py-2 text-sm">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold uppercase tracking-widest">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#F0D77A]" /> En direct
        </span>
        <span className="truncate font-medium">{live.title}</span>
        <span className="shrink-0 font-semibold text-[#F0D77A]">Rejoindre →</span>
      </div>
    </Link>
  );
}
