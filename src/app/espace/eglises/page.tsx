"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";

type Church = {
  id: string; slug: string; name: string; status: string;
  address: string | null; phone: string | null; email: string | null; whatsapp: string | null;
  description: string | null; pastor_message: string | null; service_hours: unknown;
};
type Slot = "principal" | "adjoint" | "pasteur_1" | "pasteur_2" | "pasteur_3";
type PastorForm = { full_name: string; function_title: string; phone: string; whatsapp: string; photo_path: string | null; file: File | null };
type PastorRow = { slot: Slot; full_name: string | null; function_title: string | null; phone: string | null; whatsapp: string | null; photo_path: string | null };

const STATUS: Record<string, string> = { mother: "Église mère", local: "Église locale", annex: "Annexe" };
const SLOTS: { key: Slot; label: string }[] = [
  { key: "principal", label: "Pasteur principal" },
  { key: "adjoint", label: "Pasteure assistante" },
  { key: "pasteur_1", label: "Pasteur 1 (facultatif)" },
  { key: "pasteur_2", label: "Pasteur 2 (facultatif)" },
  { key: "pasteur_3", label: "Pasteur 3 (facultatif)" },
];

const blank = (): PastorForm => ({ full_name: "", function_title: "", phone: "", whatsapp: "", photo_path: null, file: null });
const blankAll = (): Record<Slot, PastorForm> => ({
  principal: blank(), adjoint: blank(), pasteur_1: blank(), pasteur_2: blank(), pasteur_3: blank(),
});

function hoursToText(v: unknown): string {
  return Array.isArray(v) ? v.filter((x) => typeof x === "string").join("\n") : "";
}
function photoUrl(path: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return path && base ? `${base}/storage/v1/object/public/media/${path}` : null;
}
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise<Blob>((res, rej) =>
    c.toBlob((b) => (b ? res(b) : rej(new Error("blob"))), "image/jpeg", 0.82)
  );
}

export default function Page() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [churches, setChurches] = useState<Church[]>([]);
  const [selected, setSelected] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [hours, setHours] = useState("");
  const [pastors, setPastors] = useState<Record<Slot, PastorForm>>(blankAll());
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function openChurch(c: Church) {
    setSelected(c.id);
    setMsg(null);
    setAddress(c.address ?? "");
    setPhone(c.phone ?? "");
    setEmail(c.email ?? "");
    setWhatsapp(c.whatsapp ?? "");
    setDescription(c.description ?? "");
    setMessage(c.pastor_message ?? "");
    setHours(hoursToText(c.service_hours));
    const p = blankAll();
    const { data } = await supabaseBrowser()
      .from("church_pastors")
      .select("slot,full_name,function_title,phone,whatsapp,photo_path")
      .eq("church_id", c.id);
    for (const r of (data ?? []) as PastorRow[]) {
      p[r.slot] = {
        full_name: r.full_name ?? "", function_title: r.function_title ?? "",
        phone: r.phone ?? "", whatsapp: r.whatsapp ?? "", photo_path: r.photo_path, file: null,
      };
    }
    setPastors(p);
  }

  async function loadChurches(keep?: string) {
    const sb = supabaseBrowser();
    const { data: roles } = await sb.from("user_roles").select("role,church_id");
    const rs = (roles ?? []) as { role: string; church_id: string | null }[];
    const national = rs.some((r) => r.role === "super_admin" || r.role === "international");
    const ids = rs.filter((r) => (r.role === "church_admin" || r.role === "pastor") && r.church_id).map((r) => r.church_id as string);
    const { data } = await sb
      .from("churches")
      .select("id,slug,name,status,address,phone,email,whatsapp,description,pastor_message,service_hours")
      .order("name");
    const list = ((data ?? []) as Church[]).filter((c) => national || ids.includes(c.id));
    setChurches(list);
    const first = list.find((c) => c.id === keep) ?? list[0];
    if (first) await openChurch(first);
  }

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabaseBrowser().auth.getUser();
        if (data.user) {
          setSignedIn(true);
          await loadChurches();
        }
      } finally {
        setReady(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setP(slot: Slot, patch: Partial<PastorForm>) {
    setPastors((prev) => ({ ...prev, [slot]: { ...prev[slot], ...patch } }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const c = churches.find((x) => x.id === selected);
    if (!c) return;
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    const lines = hours.split("\n").map((l) => l.trim()).filter(Boolean);
    const { data, error } = await sb
      .from("churches")
      .update({
        address: address.trim() || null, phone: phone.trim() || null, email: email.trim() || null,
        whatsapp: whatsapp.trim() || null, description: description.trim() || null,
        pastor_message: message.trim() || null, service_hours: lines,
      })
      .eq("id", c.id)
      .select("id");
    if (error || !data || data.length === 0) {
      setBusy(false);
      setMsg("Les informations n'ont pas pu être enregistrées. Vous n'avez peut-être pas l'autorisation.");
      return;
    }
    let problems = 0;
    for (const s of SLOTS) {
      const f = pastors[s.key];
      const name = f.full_name.trim();
      if (!name) {
        await sb.from("church_pastors").delete().eq("church_id", c.id).eq("slot", s.key);
        continue;
      }
      let photo = f.photo_path;
      if (f.file) {
        try {
          const blob = await shrink(f.file);
          const path = `${c.slug}/pasteurs/${s.key}-${Date.now()}.jpg`;
          const up = await sb.storage.from("media").upload(path, blob, { contentType: "image/jpeg" });
          if (up.error) throw up.error;
          photo = path;
        } catch {
          problems++;
        }
      }
      const { error: e2 } = await sb.from("church_pastors").upsert(
        {
          church_id: c.id, slot: s.key, full_name: name,
          function_title: f.function_title.trim() || null, phone: f.phone.trim() || null,
          whatsapp: f.whatsapp.trim() || null, photo_path: photo,
        },
        { onConflict: "church_id,slot" }
      );
      if (e2) problems++;
    }
    await loadChurches(c.id);
    setBusy(false);
    setMsg(problems === 0 ? "Informations enregistrées." : "Enregistré, mais " + problems + " élément(s) n'ont pas pu l'être (photo ou pasteur).");
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";
  const current = churches.find((c) => c.id === selected);

  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <p className="eyebrow">Espace réservé</p>
      <h1 className="mt-2 mb-8 text-4xl text-gold-light">Gérer ma page d'église</h1>

      {!ready && <p className="text-ivory/70">Chargement...</p>}

      {ready && !signedIn && (
        <div className="card">
          <p>Vous n'êtes pas connecté.</p>
          <Link href="/connexion" className="btn-gold mt-5">Se connecter</Link>
        </div>
      )}

      {ready && signedIn && churches.length === 0 && (
        <p className="placeholder-note">Aucune église n'est rattachée à votre compte.</p>
      )}

      {ready && signedIn && churches.length > 0 && (
        <form onSubmit={save} className="space-y-8">
          <div className="card space-y-5">
            <label className="block">
              <span className="text-sm text-ivory/80">Église</span>
              <select value={selected} onChange={(e) => { const c = churches.find((x) => x.id === e.target.value); if (c) void openChurch(c); }} className={field}>
                {churches.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({STATUS[c.status] ?? c.status})</option>
                ))}
              </select>
            </label>
            {current && <Link href={`/eglises/${current.slug}`} className="btn-outline">Voir la page publique</Link>}
          </div>

          <div className="card space-y-5">
            <h2 className="text-2xl text-gold-light">Présentation</h2>
            <label className="block">
              <span className="text-sm text-ivory/80">Présentation de l'église</span>
              <textarea rows={5} value={description} onChange={(e) => setDescription(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">Mot du pasteur principal</span>
              <textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className={field} />
            </label>
          </div>

          <div className="card space-y-5">
            <h2 className="text-2xl text-gold-light">Contact</h2>
            <label className="block">
              <span className="text-sm text-ivory/80">Adresse</span>
              <input value={address} onChange={(e) => setAddress(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">Téléphone</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">WhatsApp de l'église (avec l'indicatif du pays, par exemple 241...)</span>
              <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={field} inputMode="tel" />
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">E-mail</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
            </label>
            <label className="block">
              <span className="text-sm text-ivory/80">Horaires des cultes (une ligne par culte)</span>
              <textarea rows={4} value={hours} onChange={(e) => setHours(e.target.value)} className={field} />
            </label>
          </div>

          <div className="space-y-5">
            <h2 className="text-2xl text-gold-light">Équipe pastorale</h2>
            <p className="text-sm text-ivory/70">Laissez le nom vide si vous n'avez pas ce pasteur : il ne sera pas affiché.</p>
            {SLOTS.map((s) => {
              const f = pastors[s.key];
              const img = photoUrl(f.photo_path);
              return (
                <div key={s.key} className="card space-y-4">
                  <h3 className="text-xl text-gold-light">{s.label}</h3>
                  <label className="block">
                    <span className="text-sm text-ivory/80">Nom et prénom</span>
                    <input value={f.full_name} onChange={(e) => setP(s.key, { full_name: e.target.value })} className={field} />
                  </label>
                  <label className="block">
                    <span className="text-sm text-ivory/80">Fonction</span>
                    <input value={f.function_title} onChange={(e) => setP(s.key, { function_title: e.target.value })} className={field} />
                  </label>
                  <label className="block">
                    <span className="text-sm text-ivory/80">Téléphone</span>
                    <input value={f.phone} onChange={(e) => setP(s.key, { phone: e.target.value })} className={field} inputMode="tel" />
                  </label>
                  <label className="block">
                    <span className="text-sm text-ivory/80">WhatsApp (avec l'indicatif du pays)</span>
                    <input value={f.whatsapp} onChange={(e) => setP(s.key, { whatsapp: e.target.value })} className={field} inputMode="tel" />
                  </label>
                  <div>
                    <span className="text-sm text-ivory/80">Photographie</span>
                    {img && !f.file && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt="" className="mt-2 h-24 w-24 rounded-full border-2 border-gold object-cover" />
                    )}
                    <input type="file" accept="image/*" onChange={(e) => setP(s.key, { file: e.target.files?.[0] ?? null })} className="mt-2 block w-full text-sm" />
                    {f.file && <p className="mt-1 text-xs text-ivory/60">Nouvelle photo choisie : {f.file.name}</p>}
                  </div>
                </div>
              );
            })}
          </div>

          {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
          <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">
            {busy ? "Enregistrement..." : "Enregistrer"}
          </button>
          <Link href="/espace" className="btn-outline">Retour à mon espace</Link>
        </form>
      )}
    </main>
  );
}
