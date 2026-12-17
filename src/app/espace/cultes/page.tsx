"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Church = { id: string; slug: string; name: string };
type Meeting = {
  id: string; title: string; kind: string; starts_at: string; visibility: string;
  is_live: boolean; youtube_video_id: string | null; jitsi_room: string | null; church_id: string;
};

function ytId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}
async function shrink(file: File, max: number): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/jpeg", 0.82));
}

export default function Page() {
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [churches, setChurches] = useState<Church[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [kind, setKind] = useState("youtube_live");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [churchId, setChurchId] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [link, setLink] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [links, setLinks] = useState<Record<string, string>>({});

  const load = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return setMeetings([]);
    const { data } = await supabaseBrowser()
      .from("online_meetings")
      .select("id,title,kind,starts_at,visibility,is_live,youtube_video_id,jitsi_room,church_id")
      .in("church_id", ids)
      .order("starts_at", { ascending: false })
      .limit(40);
    setMeetings((data ?? []) as Meeting[]);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseBrowser();
        const { data } = await sb.auth.getUser();
        if (!data.user) return;
        setUserId(data.user.id);
        const { data: roles } = await sb.from("user_roles").select("role,church_id");
        const rs = (roles ?? []) as { role: string; church_id: string | null }[];
        const national = rs.some((r) => r.role === "super_admin" || r.role === "international");
        const ids = rs.filter((r) => (r.role === "church_admin" || r.role === "pastor") && r.church_id).map((r) => r.church_id as string);
        const { data: cs } = await sb.from("churches").select("id,slug,name").order("name");
        const list = ((cs ?? []) as Church[]).filter((c) => national || ids.includes(c.id));
        setChurches(list);
        if (list[0]) setChurchId(list[0].id);
        await load(list.map((c) => c.id));
      } finally {
        setReady(true);
      }
    })();
  }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const church = churches.find((c) => c.id === churchId);
    if (!church || !userId) return;
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    try {
      let yt: string | null = null;
      if (kind === "youtube_live" && link.trim()) {
        yt = ytId(link);
        if (!yt) throw new Error("Ce lien YouTube n'est pas reconnu.");
      }
      let imagePath: string | null = null;
      if (file) {
        const blob = await shrink(file, 1280);
        imagePath = `${church.slug}/cultes/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const up = await sb.storage.from("media").upload(imagePath, blob, { contentType: "image/jpeg" });
        if (up.error) throw up.error;
      }
      const room = kind === "jitsi" ? `cen-${church.slug}-${Math.random().toString(36).slice(2, 10)}` : null;
      const { error } = await sb.from("online_meetings").insert({
        church_id: church.id, host_id: userId, kind, title: title.trim(),
        description: description.trim() || null, starts_at: new Date(startsAt).toISOString(),
        visibility, youtube_video_id: yt, jitsi_room: room, image_path: imagePath,
        provisioned: kind === "youtube_live" && Boolean(yt), is_live: false,
      });
      if (error) throw error;
      setTitle(""); setDescription(""); setStartsAt(""); setLink(""); setFile(null);
      setMsg("Programmé. Vous pouvez copier le lien à partager ci-dessous.");
      await load(churches.map((c) => c.id));
    } catch (err) {
      setMsg("Programmation impossible : " + (err instanceof Error ? err.message : "erreur"));
    }
    setBusy(false);
  }

  async function update(m: Meeting, patch: Record<string, unknown>, okText: string) {
    const { data, error } = await supabaseBrowser().from("online_meetings").update(patch).eq("id", m.id).select("id");
    if (error || !data || data.length === 0) return setMsg("Modification impossible. Vous n'avez peut-être pas l'autorisation.");
    setMsg(okText);
    await load(churches.map((c) => c.id));
  }

  async function goLive(m: Meeting) {
    if (m.kind === "youtube_live" && !m.youtube_video_id) {
      return setMsg("Ajoutez d'abord le lien YouTube du direct, puis passez en direct.");
    }
    await update(m, { is_live: true, provisioned: true }, "Le culte est maintenant affiché « En direct » sur le site.");
    if (m.kind === "jitsi") window.location.href = `/direct/${m.id}`;
  }

  async function saveLink(m: Meeting) {
    const id = ytId(links[m.id] ?? "");
    if (!id) return setMsg("Ce lien YouTube n'est pas reconnu.");
    await update(m, { youtube_video_id: id, provisioned: true }, "Lien YouTube enregistré.");
  }

  async function copyLink(m: Meeting) {
    const url = `${window.location.origin}/direct/${m.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setMsg("Lien copié : " + url);
    } catch {
      setMsg("Lien à copier : " + url);
    }
  }

  async function remove(m: Meeting) {
    if (!window.confirm("Supprimer cette réunion ?")) return;
    const { error } = await supabaseBrowser().from("online_meetings").delete().eq("id", m.id);
    if (error) return setMsg("Suppression impossible.");
    await load(churches.map((c) => c.id));
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";
  const churchOf = (id: string) => churches.find((c) => c.id === id)?.name ?? "";

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Programmer un culte en ligne</h1>

      {!ready && <p className="text-ivory/70">Chargement...</p>}
      {ready && !userId && <div className="card"><p>Vous n'êtes pas connecté.</p><Link href="/connexion" className="btn-gold mt-5">Se connecter</Link></div>}
      {ready && userId && churches.length === 0 && <p className="placeholder-note">Aucune église n'est rattachée à votre compte.</p>}

      {ready && userId && churches.length > 0 && (
        <div className="space-y-10">
          <form onSubmit={create} className="card space-y-5">
            <label className="block"><span className="text-sm text-ivory/80">Type de rencontre</span>
              <select value={kind} onChange={(e) => setKind(e.target.value)} className={field}>
                <option value="youtube_live">Culte ou conférence sur YouTube Live</option>
                <option value="jitsi">Réunion interactive (Jitsi) : prière, étude biblique, responsables</option>
              </select></label>
            <label className="block"><span className="text-sm text-ivory/80">Titre du culte</span>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Description</span>
              <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Église organisatrice</span>
              <select value={churchId} onChange={(e) => setChurchId(e.target.value)} className={field}>
                {churches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
            <label className="block"><span className="text-sm text-ivory/80">Date et heure</span>
              <input type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Qui peut y accéder ?</span>
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)} className={field}>
                <option value="public">Tout le monde</option>
                <option value="members">Les membres connectés seulement</option>
              </select></label>
            {kind === "youtube_live" && (
              <label className="block"><span className="text-sm text-ivory/80">Lien YouTube du direct (vous pouvez l'ajouter plus tard)</span>
                <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className={field} /></label>
            )}
            <label className="block"><span className="text-sm text-ivory/80">Image d'annonce (facultatif)</span>
              <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm" /></label>
            {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
            <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">{busy ? "Programmation..." : "Programmer"}</button>
          </form>

          <div className="space-y-4">
            <h2 className="text-2xl text-gold-light">Vos cultes et réunions</h2>
            {meetings.length === 0 && <p className="placeholder-note">Rien n'est programmé pour le moment.</p>}
            {meetings.map((m) => (
              <div key={m.id} className="card space-y-3">
                <div>
                  <p className="eyebrow">{m.kind === "jitsi" ? "Réunion Jitsi" : "YouTube Live"} · {churchOf(m.church_id)}</p>
                  <h3 className="text-xl text-gold-light">{m.title}</h3>
                  <p className="text-sm text-ivory/70">{new Date(m.starts_at).toLocaleString("fr-FR")} · {m.visibility === "public" ? "Tout le monde" : "Membres connectés"}</p>
                  <p className={"mt-1 text-sm font-semibold " + (m.is_live ? "text-gold-dark" : "text-ivory/60")}>
                    {m.is_live ? "● En direct sur le site" : "Pas en direct"}
                  </p>
                </div>
                {m.kind === "youtube_live" && (
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="block grow"><span className="text-xs text-ivory/70">{m.youtube_video_id ? "Lien YouTube enregistré. Changer :" : "Lien YouTube du direct"}</span>
                      <input value={links[m.id] ?? ""} onChange={(e) => setLinks((l) => ({ ...l, [m.id]: e.target.value }))} className={field} /></label>
                    <button onClick={() => saveLink(m)} className="btn-outline px-4 py-3 text-xs">Enregistrer</button>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {!m.is_live
                    ? <button onClick={() => goLive(m)} className="btn-gold px-4 py-2 text-xs">{m.kind === "jitsi" ? "Ouvrir la salle" : "Passer en direct"}</button>
                    : <button onClick={() => update(m, { is_live: false }, "Le direct est terminé.")} className="btn-outline px-4 py-2 text-xs">Terminer le direct</button>}
                  <button onClick={() => copyLink(m)} className="btn-outline px-4 py-2 text-xs">Copier le lien à partager</button>
                  <Link href={`/direct/${m.id}`} className="btn-outline px-4 py-2 text-xs">Voir la page</Link>
                  <button onClick={() => remove(m)} className="btn-outline px-4 py-2 text-xs">Supprimer</button>
                </div>
              </div>
            ))}
          </div>
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </div>
      )}
    </main>
  );
}
