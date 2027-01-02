"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";

export default function Template({ children }: { children: React.ReactNode }) {
  const id = String(useParams().id ?? "");
  const [theme, setTheme] = useState("");

  useEffect(() => {
    supabaseBrowser().from("sermons").select("theme").eq("id", id).maybeSingle()
      .then(({ data }) => setTheme((data as { theme: string | null } | null)?.theme ?? ""));
  }, [id]);

  return (
    <>
      {children}
      {theme && (
        <p style={{ maxWidth: 672, margin: "0 auto 24px", padding: "0 16px", fontSize: 14, color: "#3b0f8c" }}>
          <b>Thème :</b> {theme}
        </p>
      )}
    </>
  );
}
