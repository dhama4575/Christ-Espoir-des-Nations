import { MINISTRY } from "@/lib/site";
export default function Footer() {
  return (
    <footer className="mt-24 border-t border-gold/20 bg-bordeaux-dark/40">
      <div className="mx-auto max-w-6xl px-5 py-10 text-center">
        <p className="font-display text-lg tracking-widest text-gold-light">{MINISTRY.name}</p>
        <p className="mt-2 text-sm italic text-ivory/70">« {MINISTRY.slogan} »</p>
        <p className="mt-6 text-xs text-ivory/50">Ministère fondé en {MINISTRY.founded} · © {new Date().getFullYear()} CEN</p>
      </div>
    </footer>
  );
}
