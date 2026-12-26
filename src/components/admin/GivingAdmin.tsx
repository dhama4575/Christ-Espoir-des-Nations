"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

type Method = { label: string; details: string };
type Campaign = { id: string; title: string; description: string | null; is_active: boolean };

export default function GivingAdmin() {
  const [intro, setIntro] = useState("");
  const [methods, setMethods] = useState<Method[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [cTitle, setCTitle] = useState("");
  const [cDesc, setCDesc] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const sb = supabaseBrowser();
    const [s, c] = await Promise.all([
      sb.from("site_settings").select("value").eq("key", "giving").maybeSingle(),
      sb.from("donation_campaigns").select("id,title,description,is_active").order("created_at", { ascending: false }),
    ]);
    const v = ((s.data as { value: { intro?: string; methods?: Method[] } } | null)?.value ?? {}) as { intro?: string; methods?: Method[] };
    setIntro(v.intro ?? "");
    setMethods(v.methods ?? []);
    setCampaigns((c.data ?? []) as Campaign[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const value = { intro: intro.trim(), methods: methods.filter((m) => m.label.trim() && m.details.trim()).map((m) => ({ label: m.label.trim(), details: m.details.trim() })) };
    const { error } = await supabaseBrowser().from("site_settings").upsert({ key: "giving", value }, { onConflict: "key" });
    setBusy(false);
    setMsg(error ? "Enregistrement impossible." : "Modalités de don enregistrées.");
    await load();
  }

  async function addCampaign(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabaseBrowser().from("donation_campaigns").insert({ title: cTitle.trim(), description: cDesc.trim() || null });
    if (error) return setMsg("Création impossible.");
    setCTitle(""); setCDesc("");
    setMsg("Projet ajouté.");
    await load();
  }
  async function toggleCampaign(c: Campaign) {
    const { error } = await supabaseBrowser().from("donation_campaigns").update({ is_active: !c.is_active }).eq("id", c.id);
    if (error) return setMsg("Modification impossible.");
    await load();
  }
  async function removeCampaign(c: Campaign) {
    if (!window.confirm("Supprimer ce projet ?")) return;
    const { error } = await supabaseBrowser().from("donation_campaigns").delete().eq("id", c.id);
    if (error) return setMsg("Suppression impossible.");
    await load();
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <div className="space-y-8">
      <p className="placeholder-note">Le paiement en ligne n'est pas encore branché : la page Dons affiche seulement les moyens de don que vous indiquez ici (numéro de mobile money, compte bancaire, etc.). N'écrivez que des informations exactes.</p>
      <form onSubmit={saveSettings} className="card space-y-5">
        <h2 className="text-2xl text-gold-light">Comment donner</h2>
        <label className="block"><span className="text-sm text-ivory/80">Message d'introduction (facultatif)</span>
          <textarea rows={3} value={intro} onChange={(e) => setIntro(e.target.value)} className={field} /></label>
        {methods.map((m, i) => (
          <div key={i} className="rounded-xl border border-gold/30 p-4 space-y-3">
            <label className="block"><span className="text-sm text-ivory/80">Nom du moyen (par exemple : Mobile money, Virement bancaire)</span>
              <input value={m.label} onChange={(e) => setMethods((l) => l.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} className={field} /></label>
            <label className="block"><span className="text-sm text-ivory/80">Détails (numéro, nom du compte, instructions)</span>
              <textarea rows={3} value={m.details} onChange={(e) => setMethods((l) => l.map((x, j) => (j === i ? { ...x, details: e.target.value } : x)))} className={field} /></label>
            <button type="button" onClick={() => setMethods((l) => l.filter((_, j) => j !== i))} className="btn-outline px-4 py-2 text-xs">Retirer ce moyen</button>
          </div>
        ))}
        <button type="button" onClick={() => setMethods((l) => [...l, { label: "", details: "" }])} className="btn-outline">Ajouter un moyen de don</button>
        {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
        <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-60">Enregistrer</button>
      </form>

      <form onSubmit={addCampaign} className="card space-y-5">
        <h2 className="text-2xl text-gold-light">Ajouter un projet à soutenir</h2>
        <label className="block"><span className="text-sm text-ivory/80">Titre du projet</span>
          <input required value={cTitle} onChange={(e) => setCTitle(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Description</span>
          <textarea rows={4} value={cDesc} onChange={(e) => setCDesc(e.target.value)} className={field} /></label>
        <button type="submit" className="btn-gold">Ajouter le projet</button>
      </form>

      <div className="space-y-3">
        <h2 className="text-2xl text-gold-light">Projets</h2>
        {campaigns.length === 0 && <p className="placeholder-note">Aucun projet.</p>}
        {campaigns.map((c) => (
          <div key={c.id} className="card space-y-3">
            <p className="text-lg text-gold-light">{c.title}</p>
            <p className={"text-sm font-semibold " + (c.is_active ? "text-gold-dark" : "text-ivory/60")}>{c.is_active ? "● Affiché sur le site" : "Masqué"}</p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => toggleCampaign(c)} className="btn-outline px-4 py-2 text-xs">{c.is_active ? "Masquer" : "Afficher"}</button>
              <button onClick={() => removeCampaign(c)} className="btn-outline px-4 py-2 text-xs">Supprimer</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
