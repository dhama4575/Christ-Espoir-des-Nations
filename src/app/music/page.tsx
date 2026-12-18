import MusicPlayer, { type Album, type Playlist, type Track } from "@/components/MusicPlayer";
import { supabaseServer } from "@/lib/supabase-server";

export const revalidate = 60;
export const metadata = { title: "CEN MUSIC · Christ Espoir des Nations" };

type Ref<T> = T | T[] | null;
type TrackRow = {
  id: string; title: string; artist: string | null; audio_path: string; cover_path: string | null;
  category: string; album_id: string | null;
  albums: Ref<{ title: string; cover_path: string | null }>;
  churches: Ref<{ name: string }>;
};
type AlbumRow = { id: string; title: string; artist: string | null; cover_path: string | null };
type PlaylistRow = { id: string; title: string; description: string | null; playlist_tracks: { track_id: string; position: number }[] | null };

const one = <T,>(v: Ref<T>): T | null => (Array.isArray(v) ? v[0] ?? null : v);

export default async function Page() {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const url = (p: string | null) => (p ? `${base}/storage/v1/object/public/media/${p}` : null);
  let tracks: Track[] = [];
  let albums: Album[] = [];
  let playlists: Playlist[] = [];
  let failed = false;
  try {
    const sb = supabaseServer();
    const [t, a, p] = await Promise.all([
      sb.from("tracks")
        .select("id,title,artist,audio_path,cover_path,category,album_id,albums(title,cover_path),churches(name)")
        .eq("is_published", true).eq("rights_confirmed", true)
        .order("created_at", { ascending: false }).limit(300),
      sb.from("albums").select("id,title,artist,cover_path").order("title"),
      sb.from("playlists").select("id,title,description,playlist_tracks(track_id,position)").eq("is_published", true).order("title"),
    ]);
    if (t.error) failed = true;
    else {
      tracks = ((t.data ?? []) as unknown as TrackRow[]).map((r) => {
        const al = one(r.albums);
        return {
          id: r.id, title: r.title, artist: r.artist, audio_url: url(r.audio_path) ?? "",
          cover_url: url(r.cover_path ?? al?.cover_path ?? null), album: al?.title ?? null,
          album_id: r.album_id, category: r.category, church: one(r.churches)?.name ?? null,
        };
      });
    }
    albums = ((a.data ?? []) as AlbumRow[]).map((x) => ({ id: x.id, title: x.title, artist: x.artist, cover_url: url(x.cover_path) }));
    playlists = ((p.data ?? []) as unknown as PlaylistRow[]).map((x) => ({
      id: x.id, title: x.title, description: x.description,
      track_ids: (x.playlist_tracks ?? []).sort((m, n) => m.position - n.position).map((r) => r.track_id),
    }));
  } catch {
    failed = true;
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-16">
      <p className="eyebrow">Louange et adoration</p>
      <h1 className="mt-2 mb-3 text-4xl text-gold-light">CEN MUSIC</h1>
      <p className="mb-10 max-w-2xl text-ivory/70">Écoutez les chants de louange, d'adoration, les musiques chrétiennes, les chorales et les productions du ministère.</p>
      {failed && <p className="placeholder-note mb-8">Impossible de charger la musique pour le moment.</p>}
      <MusicPlayer tracks={tracks} albums={albums} playlists={playlists} />
    </main>
  );
}
