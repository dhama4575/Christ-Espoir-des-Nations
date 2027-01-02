"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";

type T = { title: string; audio_path: string | null; is_published: boolean; rights_confirmed: boolean; allow_download: boolean };

export default function Template({ children }: { children: React.ReactNode }) {
  const id = String(useParams().id ?? "");
  const [t, setT] = useState<T | null>(null);
  const [admin, setAdmin] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser();
      const { data } = await sb.from("tracks").select("title,audio_path,is_published,rights_confirmed,allow_download").eq("id", id).maybeSingle();
      setT(data as T | null);
      const { data: roles } = await sb.from("user_roles").select("role");
      setAdmin(Boolean(roles?.some((r: { role: string }) => r.role === "super_admin" || r.role === "international")));
    })();
  }, [id]);

  async function changer(allow: boolean) {
    const { data, error } = await supabaseBrowser().from("tracks").update({ allow_download: allow }).eq("id", id).select("id");
    if (error || !data?.length) return setMsg("Modification refusée.");
    setT((x) => (x ? { ...x, allow_download: allow } : x));
    setMsg(allow ? "Téléchargement autorisé." : "Téléchargement désactivé.");
  }

  const autorise = t && t.audio_path && t.is_published && t.rights_confirmed && t.allow_download;
  const url = autorise
    ? supabaseBrowser().storage.from("media").getPublicUrl(t.audio_path as string, { download: `${t.title}.${(t.audio_path as string).split(".").pop()}` }).data.publicUrl
    : "";

  return (
    <>
      {children}
      <div style={{ maxWidth: 480, margin: "0 auto 24px", padding: "0 16px", textAlign: "center" }}>
        {url && <a href={url} className="btn-gold">Télécharger</a>}
        {admin && t && t.rights_confirmed && (
          <label style={{ display: "flex", gap: 10, justifyContent: "center", alignItems: "center", marginTop: 16, fontSize: 14 }}>
            <input type="checkbox" checked={t.allow_download} onChange={(e) => changer(e.target.checked)} style={{ width: 18, height: 18 }} />
            Les droits permettent le téléchargement
          </label>
        )}
        {msg && <p style={{ fontSize: 13, marginTop: 8 }}>{msg}</p>}
      </div>
    </>
  );
}
