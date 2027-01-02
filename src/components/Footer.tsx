import Link from "next/link";
import GlobalPlayer from "@/components/GlobalPlayer";
import Compteur from "@/components/Compteur";
import { MINISTRY } from "@/lib/site";

const LIENS = [
  { href: "/artiste", label: "Espace artiste" },
  { href: "/calendrier", label: "Calendrier" },
  { href: "/evenements", label: "Événements" },
  { href: "/temoignages", label: "Témoignages" },
  { href: "/priere", label: "Prière" },
  { href: "/contact", label: "Contact" },
];

export default function Footer() {
  return (
    <>
      <footer className="mt-24 bg-bordeaux-dark text-white">
        <div className="h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
        <div className="mx-auto max-w-6xl px-5 py-12 text-center">
          <p className="font-display text-2xl text-[#F0D77A]">{MINISTRY.name}</p>
          <p className="mt-3 text-sm italic text-white/80">« {MINISTRY.slogan} »</p>
          <nav aria-label="Liens utiles" className="mt-6 flex flex-wrap justify-center gap-2">
            {LIENS.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white">{l.label}</Link>
            ))}
          </nav>
          <p className="mt-6 text-xs text-white/60">Ministère fondé en {MINISTRY.founded} · © {new Date().getFullYear()} CEN</p>
        </div>
      </footer>
      <GlobalPlayer />
      <Compteur />
    </>
  );
}
