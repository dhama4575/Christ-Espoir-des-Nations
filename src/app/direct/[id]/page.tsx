"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase";

type ChurchRef = { name: string; slug: string };
type M = {
  id: string; title: string; kind: string; description: string | null; starts_at: string;
  is_live: boolean; youtube_video_id: string | null; jitsi_room: string | null;
  churches: ChurchRef | ChurchRef[] | null;
};

export default function Page() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : (params?.id as string | undefined);
  const [state, setState] = useState<"loading" | "missing" | "ready">("loading");
  const [m, setM] = useState<M | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const { data, error } = await supabaseBrowser()
          .from("online_meetings")
          .select("id,title,kind,description,starts_at,is_live,youtube_video_id,jitsi_room,churches(name,slug)")
          .eq("id", id)
          .maybeSingle();
        if (error || !data) return setState("missing");
        setM(data as unknown as M);
        setState("ready");
      } catch {
        setState("missing");
      }
    })();
  }, [id]);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: m?.title ?? "Culte en ligne", url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* partage annulé */
    }
  }

  if (state === "loading") return <main className="mx-auto max-w-3xl px-5 py-24"><p className="text-ivory/70">Chargement...</p></main>;
  if (state === "missing" || !m) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-24 space-y-6">
        <p className="placeholder-note">Cette réunion est introuvable, ou elle est réservée aux membres connectés.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/connexion" className="btn-gold">Se connecter</Link>
          <Link href="/direct" className="btn-outline">Tous les cultes en ligne</Link>
        </div>
      </main>
    );
  }

  const church = Array.isArray(m.churches) ? m.churches[0] : m.churches;
  const jitsiUrl = m.jitsi_room ? `https://meet.jit.si/${m.jitsi_room}` : null;
  const startsText = new Date(m.starts_at).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  return (
    <main className="mx-auto max-w-4xl px-5 py-12">
      <div className="flex flex-wrap items-center gap-2">
        {m.is_live && (
          <span className="inline-flex items-center gap-2 rounded-full bg-bordeaux px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#F0D77A]" /> En direct
          </span>
        )}
        <span className="eyebrow">{m.kind === "jitsi" ? "Réunion en ligne" : "Culte sur YouTube"}</span>
      </div>
      <h1 className="mt-3 text-3xl text-gold-light md:text-5xl">{m.title}</h1>
      <p className="mt-2 text-ivory/70">{startsText}{church ? " · " + church.name : ""}</p>
      {m.description && <p className="mt-5 whitespace-pre-line text-lg leading-relaxed">{m.description}</p>}

      <div className="mt-8">
        {m.kind === "youtube_live" && (m.youtube_video_id ? (
          <div className="card overflow-hidden p-0">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${m.youtube_video_id}?rel=0`}
              title={m.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen
              className="aspect-video w-full"
            />
          </div>
        ) : (
          <p className="placeholder-note">Le lien du direct sera ajouté par l'organisateur avant le culte.</p>
        ))}

        {m.kind === "jitsi" && (m.is_live && jitsiUrl ? (
          <div className="space-y-4">
            <div className="card overflow-hidden p-0">
              <iframe
                src={jitsiUrl} title={m.title}
                allow="camera; microphone; fullscreen; display-capture; autoplay"
                className="h-[70vh] w-full"
              />
            </div>
            <a href={jitsiUrl} target="_blank" rel="noopener noreferrer" className="btn-gold">Ouvrir la réunion dans une nouvelle page</a>
            <p className="text-xs text-ivory/60">Sur iPhone, la réunion peut s'ouvrir dans l'application Jitsi Meet.</p>
          </div>
        ) : (
          <p className="placeholder-note">La salle s'ouvrira lorsque l'organisateur la rejoindra. Revenez à cette page à l'heure prévue.</p>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <button onClick={share} className="btn-outline">{copied ? "Lien copié" : "Partager ce lien"}</button>
        <Link href="/direct" className="btn-outline">Tous les cultes en ligne</Link>
      </div>
    </main>
  );
}
