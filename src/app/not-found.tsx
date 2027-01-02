import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-5 py-16 text-center">
      <p className="text-6xl font-extrabold text-[#6D28D9]">404</p>
      <h1 className="mt-3 text-2xl font-extrabold text-[#1e0b45]">Page introuvable</h1>
      <p className="mt-2 text-sm text-[#6b6480]">Cette page n’existe pas ou a été déplacée.</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-[#5B21B6] px-6 py-3 text-sm font-bold text-white">Retour à l’accueil</Link>
    </main>
  );
}
