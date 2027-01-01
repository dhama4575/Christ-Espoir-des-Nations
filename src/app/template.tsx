"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";

const MENU = [
  { href: "/", label: "Accueil", d: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/eglises", label: "Églises", d: "M12 2v5M9.5 4.5h5M6 21V11l6-4 6 4v10M3 21h18M10 21v-4a2 2 0 0 1 4 0v4" },
  { href: "/music", label: "Musique", d: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" },
  { href: "/direct", label: "Cultes", d: "M3 7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM15 10l6-3v10l-6-3" },
];

type Pub = { image_path?: string; link?: string };
const pill: React.CSSProperties = { display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 999, padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer", border: 0 };

function Publicite() {
  const [pub, setPub] = useState<Pub>({});
  const [link, setLink] = useState("");
  const [admin, setAdmin] = useState(false);
  const [closed, setClosed] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser();
      const { data } = await sb.from("site_settings").select("value").eq("key", "publicite").maybeSingle();
      const v = (data?.value ?? {}) as Pub;
      setPub(v);
      setLink(v.link ?? "");
      const { data: roles } = await sb.from("user_roles").select("role");
      setAdmin(Boolean(roles?.some((r: { role: string }) => r.role === "super_admin" || r.role === "international")));
    })();
  }, []);

  async function enregistrer(v: Pub, ok: string) {
    if (v.link && !v.link.startsWith("https://")) return setMsg("Le lien doit commencer par https://");
    const { error } = await supabaseBrowser().from("site_settings").upsert({ key: "publicite", value: v });
    if (error) return setMsg("Enregistrement impossible.");
    setPub(v);
    setCl
