import Image from "next/image";
import Link from "next/link";
import { NAV } from "@/lib/site";

export default function Header() {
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
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-[13px] font-medium uppercase tracking-wide text-ivory hover:text-bordeaux">{n.label}</Link>
          ))}
        </nav>
        {/* Menu mobile sans JavaScript */}
        <details className="relative xl:hidden">
          <summary className="cursor-pointer list-none rounded-full border border-bordeaux/50 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-bordeaux">Menu</summary>
          <div className="absolute right-0 mt-3 w-64 rounded-2xl border border-bordeaux/15 bg-white p-4 shadow-glow">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="block border-b border-bordeaux/10 py-3 text-sm font-medium uppercase tracking-wide text-ivory last:border-0">{n.label}</Link>
            ))}
          </div>
        </details>
      </div>
    </header>
  );
}
