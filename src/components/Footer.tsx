import { MINISTRY } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="mt-24 bg-bordeaux-dark text-white">
      <div className="h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent" />
      <div className="mx-auto max-w-6xl px-5 py-12 text-center">
        <p className="font-display text-2xl text-[#F0D77A]">{MINISTRY.name}</p>
        <p className="mt-3 text-sm italic text-white/80">« {MINISTRY.slogan} »</p>
        <p className="mt-6 text-xs text-white/60">Ministère fondé en {MINISTRY.founded} · © {new Date().getFullYear()} CEN</p>
      </div>
    </footer>
  );
}
