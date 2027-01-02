"use client";

export default function Erreur({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-5 py-16 text-center">
      <h1 className="text-2xl font-extrabold text-[#1e0b45]">Un problème est survenu</h1>
      <p className="mt-2 text-sm text-[#6b6480]">Vérifiez votre connexion, puis réessayez.</p>
      <button type="button" onClick={reset} className="mt-6 rounded-full bg-[#5B21B6] px-6 py-3 text-sm font-bold text-white">Réessayer</button>
      <p className="mt-4 text-sm">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="font-bold text-[#6D28D9]">Retour à l’accueil</a>
      </p>
    </main>
  );
}
