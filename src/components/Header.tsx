"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, MAIN_HREFS } from "@/lib/nav";

export default function Header() {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const moreBox = useRef<HTMLDivElement>(null);

  // Les menus se ferment dès qu'on change de page.
  useEffect(() => {
    setOpen(false);
    setMore(false);
  }, [pathname]);

  // Les menus se ferment si on touche à côté ou si on appuie sur Échap.
  useEffect(() => {
    if (!open && !more) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (open && box.current && !box.current.contains(t)) setOpen(false);
      if (more && moreBox.current && !moreBox.current.contains(t)) setMore(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); setMore(false); }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, more]);

  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const main = NAV.filter((n) => MAIN_HREFS.includes(n.href));
  const others = NAV.filter((n) => !MAIN_HREFS.includes(n.href));
  const linkCls = (href: string) =>
    "text-[13px] font-medium uppercase tracking-wide hover:text-bordeaux " + (active(href) ? "text-bordeaux" : "text-ivory");

  return (
    <header className="sticky top-0 z-50 border-b border-gold/40 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/brand/logo-cen.jpeg" alt="Logo Christ Espoir des Nations" width={48} height={48} className="h-12 w-12 object-contain" priority />
          <span className="font-display text-base font-semibold leading-tight text-gold-light">
            Christ Espoir<br className="sm:hidden" /> des Nations
          </span>
        </Link>

        <nav className="hidden items-center gap-5 xl:flex">
          {main.map((n) => (
            <Link key={n.href} href={n.href} className={linkCls(n.href)}>{n.label}</Link>
          ))}
          <div ref={moreBox} className="relative">
            <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className={linkCls("/zz") + " uppercase"}>
              Plus ▾
            </button>
            {more && (
              <div className="absolute right-0 mt-3 w-64 rounded-2xl border border-bordeaux/15 bg-white p-4 shadow-glow">
                {others.map((n) => (
                  <Link key={n.href} href={n.href} onClick={() => setMore(false)}
                    className={"block border-b border-bordeaux/10 py-2.5 text-sm font-medium uppercase tracking-wide last:border-0 " + (active(n.href) ? "text-bordeaux" : "text-ivory")}>
                    {n.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <Link href="/connexion" className="btn-outline px-4 py-2 text-xs">Connexion</Link>
        </nav>

        <div ref={box} className="relative xl:hidden">
          <button type="button" aria-expanded={open} aria-label="Ouvrir le menu" onClick={() => setOpen((v) => !v)}
            className="rounded-full border border-bordeaux/50 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-bordeaux">
            {open ? "Fermer" : "Menu"}
          </button>
          {open && (
            <div className="absolute right-0 mt-3 max-h-[75vh] w-64 overflow-y-auto rounded-2xl border border-bordeaux/15 bg-white p-4 shadow-glow">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
                  className={"block border-b border-bordeaux/10 py-3 text-sm font-medium uppercase tracking-wide " + (active(n.href) ? "text-bordeaux" : "text-ivory")}>
                  {n.label}
                </Link>
              ))}
              <Link href="/connexion" onClick={() => setOpen(false)} className="btn-gold mt-4 w-full">Connexion</Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
