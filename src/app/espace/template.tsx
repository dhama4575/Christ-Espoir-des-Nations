"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";

const BOUTONS = [
  { href: "/espace/evenements", label: "Événements", d: "M4 6h16v15H4zM4 10h16M8 3v5M16 3v5" },
  { href: "/espace/publicite", label: "Publicité", d: "M3 10v4h4l10 5V5L7 10zM20 9v6" },
  { href: "/priere", label: "Prières", d: "M12 20S3 15 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 15 12 20 12 20z" },
];

export default function Template({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    supabaseBrowser().from("user_roles").select("role").then(({ data }) => {
      setAdmin(Boolean(data?.some((r: { role: string }) => r.role === "super_admin" || r.role === "international")));
    });
  }, []);

  return (
    <>
      {children}
      {admin && path === "/espace" && (
        <div style={{ maxWidth: 672, margin: "0 auto 24px", padding: "0 20px", display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
          {BOUTONS.map((b) => (
            <Link key={b.href} href={b.href}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: "14px 6px", borderRadius: 18, background: "#fff", color: "#1e0b45", fontSize: 11, fontWeight: 600, border: "1px solid rgba(91,33,182,0.10)", boxShadow: "0 6px 18px rgba(30,11,69,0.07)" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#5B21B6" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={b.d} /></svg>
              {b.label}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
