import Image from "next/image";
import Link from "next/link";
import { NAV } from "@/lib/site";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-gold/20 bg-ink/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/brand/logo-cen.jpeg" alt="Logo Christ Espoir des Nations" width={48} height={48} className="h-12 w-12 object-contain" priority />
          <span className="font-display text-sm tracking-[0.25em] text-gold-light">CEN</span>
        </Link>
        <nav className="hidden gap-7 md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-sm uppercase tracking-widest text-ivory/80 hover:text-gold-light">{n.label}</Link>
          ))}
        </nav>
        {/* Menu mobile sans JavaScript */}
        <details className="relative md:hidden">
          <summary className="cursor-pointer list-none rounded-full border border-gold/40 px-4 py-2 text-xs uppercase tracking-widest text-gold-light">Menu</summary>
          <div className="absolute right-0 mt-3 w-60 rounded-2xl border border-gold/20 bg-ink-soft p-4 shadow-glow">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="block py-2 text-sm uppercase tracking-widest text-ivory/90">{n.label}</Link>
            ))}
          </div>
        </details>
      </div>
    </header>
  );
}
