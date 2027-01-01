../../../src/app/music/[id]/
import Link from "next/link";
import { notFound } from "next/navigation";

// Page d'une chanson : /music/[id]
// La clé « publishable » est publique ; les règles RLS protègent les données.
const SUPABASE = "https://wjxioxggqqtkwgmajfhz.supabase.co";
const KEY = "sb_publishable_iHxnpl4gnlhVO2J5rjMyYg__4-VS3e4";
const SITE = "https://christ-espoir-des-nations.vercel.app";

type Track = {
  id: string;
  title: string;
  artist: string | null;
  category: string | null;
  audio_path: string | null;
  cover_path: string | null;
  rights_holder: string | null;
};

const fileUrl = (path: string) =>
  `${SUPABASE}/storage/v1/object/public/media/${path}`;

async function getTrack(id: string): Promise<Track | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const res = await fetch(
    `${SUPABASE}/rest/v1/tracks?id=eq.${id}&is_published=eq.true&rights_confirmed=eq.true&select=id,title,artist,category,audio_path,cover_path,rights_holder`,
    { headers: { apikey: KEY }, cache: "no-store" }
  );
  if (!res.ok) throw new Error("Impossible de charger la chanson");
  const rows: Track[] = await res.json();
  return rows[0] ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const track = await getTrack((await params).id);
  return { title: track ? `${track.title} · CEN MUSIC` : "CEN MUSIC" };
}

export default async function TrackPage({ params }: { params: Promise<{ id: string }> }) {
  const track = await getTrack((await params).id);
  if (!track) notFound();

  const share = `https://wa.me/?text=${encodeURIComponent(
    `Écoute « ${track.title} » sur CEN MUSIC : ${SITE}/music/${track.id}`
  )}`;

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", padding: "24px 16px", textAlign: "center" }}>
      <p style={{ textAlign: "left" }}>
        <Link href="/music">‹ CEN MUSIC</Link>
      </p>
      {track.cover_path && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={fileUrl(track.cover_path)}
          alt={`Pochette de ${track.title}`}
          style={{ width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 16 }}
        />
      )}
      <h1 style={{ fontSize: 26, fontWeight: 700, marginTop: 16 }}>{track.title}</h1>
      <p>{track.artist ?? "CEN MUSIC"}</p>
      {track.category && <p style={{ opacity: 0.7, textTransform: "capitalize" }}>{track.category}</p>}

      {track.audio_path ? (
        <audio
          controls
          controlsList="nodownload"
          preload="metadata"
          src={fileUrl(track.audio_path)}
          style={{ width: "100%", marginTop: 16 }}
        />
      ) : (
        <p>Audio non disponible pour le moment.</p>
      )}

      <a
        href={share}
        target="_blank"
        rel="noopener noreferrer"
        style={{ display: "inline-block", marginTop: 20, padding: "12px 20px", borderRadius: 999, background: "#5B21B6", color: "#fff" }}
      >
        Partager sur WhatsApp
      </a>
      {track.rights_holder && (
        <p style={{ marginTop: 20, fontSize: 13, opacity: 0.7 }}>Droits : {track.rights_holder}</p>
      )}
    </div>
  );
}
