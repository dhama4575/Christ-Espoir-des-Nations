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

function Publicite() {
  const [img, setImg] = useState("");
  const [admin, setAdmin] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const sb = supabaseBrowser();
      const { data } = await sb.from("site_settings").select("value").eq("key", "publicite").maybeSingle();
      const p = (data?.value as { image_path?: string } | null)?.image_path;
      if (p) setImg(sb.storage.from("media").getPublicUrl(p).data.publicUrl);
      const { data: roles } = await sb.from("user_roles").select("role");
      setAdmin(Boolean(roles?.some((r: { role: string }) => r.role === "super_admin" || r.role === "international")));
    })();
  }, []);

  async function enregistrer(path: string) {
    const sb = supabaseBrowser();
    const { error } = await sb.from("site_settings").upsert({ key: "publicite", value: path ? { image_path: path } : {} });
    if (error) return setMsg("Enregistrement impossible.");
    setImg(path ? sb.storage.from("media").getPublicUrl(path).data.publicUrl : "");
    setMsg(path ? "Publicité publiée." : "Publicité retirée.");
  }

  async function choisir(file?: File) {
    if (!file) return;
    setMsg("Envoi en cours...");
    const path = `site/pub-${Date.now()}.${file.name.split(".").pop()}`;
    const { error } = await supabaseBrowser().storage.from("media").upload(path, file, { contentType: file.type });
    if (error) return setMsg("Envoi refusé.");
    await enregistrer(path);
  }

  if (!img && !admin) return null;
  return (
    <section data-zoom style={{ maxWidth: 768, margin: "0 auto 16px", padding: "0 16px" }}>
      <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, color: "#6b6480", marginBottom: 6 }}>PUBLICITÉ</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img && <img src={img} alt="Publicité" loading="lazy" style={{ width: "100%", borderRadius: 24 }} />}
      {admin && (
        <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
          <label className="btn-gold" style={{ cursor: "pointer", fontSize: 12 }}>
            {img ? "Changer l’image" : "Ajouter une image"}
            <input type="file" accept="image/*" hidden onChange={(e) => choisir(e.target.files?.[0])} />
          </label>
          {img && <button type="button" className="btn-outline" style={{ fontSize: 12 }} onClick={() => enregistrer("")}>Retirer</button>}
        </div>
      )}
      {msg && <p style={{ fontSize: 13, marginTop: 6 }}>{msg}</p>}
    </section>
  );
}

export default function Template({ children }: { children: React.ReactNode }) {
  const [src, setSrc] = useState("");
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    // La musique attend que le visiteur appuie sur lecture
    if (!sessionStorage.getItem("cen-visite")) {
      sessionStorage.setItem("cen-visite", "1");
      sessionStorage.setItem("cen-pause", "1");
    }
    const click = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      if (!(el instanceof HTMLImageElement)) return;
      if (el.closest("header, nav, footer, button, label, [data-lecteur], [data-zoom]")) return;
      e.preventDefault();
      e.stopPropagation();
      window.history.pushState({ zoom: true }, "");
      setSrc(el.currentSrc || el.src);
    };
    const back = () => setSrc("");
    window.addEventListener("click", click, true);
    window.addEventListener("popstate", back);
    return () => {
      window.removeEventListener("click", click, true);
      window.removeEventListener("popstate", back);
    };
  }, []);

  const close = () => window.history.back();
  const retour = () => (window.history.length > 1 ? router.back() : router.push("/"));

  return (
    <>
      <style>{`
        [data-lecteur] > div[style*="left: 8px"] { bottom: calc(env(safe-area-inset-bottom) + 68px) !important; }
        body > footer { padding-bottom: 80px; }
        .card { border-radius: 20px; box-shadow: 0 10px 30px rgba(46,16,101,0.08); }
        .btn-gold, .btn-outline { border-radius: 999px; transition: transform .15s ease; }
        .btn-gold:active, .btn-outline:active, nav a:active { transform: scale(.96); }
      `}</style>
      {children}
      {path === "/" && <Publicite />}

      {path !== "/" && (
        <button type="button" onClick={retour}
          style={{ position: "fixed", left: 12, bottom: "calc(env(safe-area-inset-bottom) + 152px)", zIndex: 800, background: "rgba(255,255,255,0.9)", color: "#3b0f8c", border: "1px solid rgba(91,33,182,0.18)", borderRadius: 999, padding: "8px 16px", fontWeight: 700, boxShadow: "0 8px 20px rgba(0,0,0,0.25)" }}>
          ‹ Retour
        </button>
      )}

      <nav aria-label="Menu principal"
        style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 850, display: "flex", background: "rgba(255,255,255,0.86)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", borderTop: "1px solid rgba(91,33,182,0.10)", paddingBottom: "env(safe-area-inset-bottom)", boxShadow: "0 -4px 16px rgba(46,16,101,0.10)" }}>
        {MENU.map((m) => {
          const actif = m.href === "/" ? path === "/" : path.startsWith(m.href);
          return (
            <Link key={m.href} href={m.href}
              style={{ flex: 1, textAlign: "center", padding: "8px 0", color: actif ? "#5B21B6" : "#6b6480", fontWeight: actif ? 700 : 500, fontSize: 11 }}>
              <span style={{ display: "flex", justifyContent: "center", alignItems: "center", width: 52, height: 28, margin: "0 auto 2px", borderRadius: 999, background: actif ? "rgba(91,33,182,0.12)" : "transparent" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={actif ? 2.2 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={m.d} /></svg>
              </span>
              {m.label}
            </Link>
          );
        })}
      </nav>

      {src && (
        <div data-zoom role="dialog" aria-modal="true" onClick={close}
          style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.95)", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
          <button type="button" onClick={(e) => { e.stopPropagation(); close(); }}
            style={{ position: "absolute", top: "calc(env(safe-area-inset-top) + 12px)", left: 12, color: "#fff", background: "rgba(255,255,255,0.18)", borderRadius: 999, padding: "10px 18px", fontWeight: 700 }}>
            ‹ Retour
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "100%", maxHeight: "85vh", objectFit: "contain" }} />
        </div>
      )}
    </>
  );
}
