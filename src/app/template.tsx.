"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function Template({ children }: { children: React.ReactNode }) {
  const [src, setSrc] = useState("");
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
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
      {children}

      {path !== "/" && (
        <button type="button" onClick={retour}
          style={{ position: "fixed", left: 12, bottom: "calc(env(safe-area-inset-bottom) + 92px)", zIndex: 800, background: "#fff", color: "#3b0f8c", border: "2px solid #C9A227", borderRadius: 999, padding: "10px 18px", fontWeight: 700, boxShadow: "0 8px 20px rgba(0,0,0,0.25)" }}>
          ‹ Retour
        </button>
      )}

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
