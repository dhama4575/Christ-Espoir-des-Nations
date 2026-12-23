"use client";

import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const KEY = "cen-install-dismissed";

export default function PwaRegister() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* l'application fonctionne aussi sans service worker */
      });
    }
    let dismissed = false;
    try { dismissed = localStorage.getItem(KEY) === "1"; } catch { /* stockage indisponible */ }
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (dismissed || standalone) return;

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIos) {
      setIos(true);
      setHidden(false);
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
      setHidden(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  function close() {
    setHidden(true);
    try { localStorage.setItem(KEY, "1"); } catch { /* ignoré */ }
  }
  async function install() {
    if (!evt) return;
    await evt.prompt();
    await evt.userChoice;
    close();
  }

  if (hidden || (!evt && !ios)) return null;
  return (
    <div className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-md rounded-2xl border border-gold/50 bg-white p-4 shadow-glow sm:left-auto sm:right-4 sm:mx-0">
      <p className="font-display text-lg text-gold-light">Installer l'application CEN</p>
      {ios ? (
        <p className="mt-1 text-sm text-ivory/80">Touchez le bouton Partager de Safari, puis « Sur l'écran d'accueil ».</p>
      ) : (
        <p className="mt-1 text-sm text-ivory/80">Ouvrez le site comme une application, directement depuis votre écran d'accueil.</p>
      )}
      <div className="mt-3 flex gap-2">
        {!ios && <button type="button" onClick={install} className="btn-gold px-4 py-2 text-xs">Installer</button>}
        <button type="button" onClick={close} className="btn-outline px-4 py-2 text-xs">{ios ? "J'ai compris" : "Plus tard"}</button>
      </div>
    </div>
  );
}
