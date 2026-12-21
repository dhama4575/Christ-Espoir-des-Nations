"use client";

import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";
import { TEACHINGS } from "@/lib/content";

type Teaching = {
  id: string; day_label: string | null; title: string; body: string;
  declaration_title: string | null; declaration: string | null; amen: string | null; is_published: boolean;
};

export default function TeachingsAdmin({ userId }: { userId: string }) {
  const [items, setItems] = useState<Teaching[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [declTitle, setDeclTitle] = useState("");
  const [decl, setDecl] = useState("");
  const [amen, setAmen] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabaseBrowser().from("teachings")
      .select("id,day_label,title,body,declaration_title,declaration,amen,is_published").order("created_at", { ascending: false });
    setItems((data ?? []) as Teaching[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  function reset() { setEditing(null); setLabel(""); setTitle(""); setBody(""); setDeclTitle(""); setDecl(""); setAmen(""); }
  function edit(t: Teaching) {
    setEditing(t.id); setLabel(t.day_label ?? ""); setTitle(t.title); setBody(t.body);
    setDeclTitle(t.declaration_title ?? ""); setDecl(t.declaration ?? ""); setAmen(t.amen ?? "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function importCurrent() {
    setBusy(true);
    const rows = TEACHINGS.map((t) => ({
      day_label: t.day, title: t.title, body: t.paragraphs.join("\n\n"), declaration_title: t.declarationTitle,
      declaration: t.declaration.join("\n\n"), amen: t.amen, is_published: true, created_by: userId,
    }));
    const { error } = await supabaseBrowser().from("teachings").insert(rows);
    setBusy(false);
    setMsg(error ? "Import impossible." : "L'enseignement actuel a été importé. Vous pouvez maintenant le modifier.");
    await load();
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const values = {
      day_label: label.trim() || null, title: title.trim(), body: body.trim(),
      declaration_title: declTitle.trim() || null, declaration: decl.trim() || null, amen: amen.trim() || null,
    };
    const sb = supabaseBrowser();
    const r = editing
      ? await sb.from("teachings").update(values).eq("id", editing)
      : await sb.from("teachings").insert({ ...values, is_published: true, created_by: userId });
    setBusy(false);
    if (r.error) return setMsg("Enregistrement impossible : " + r.error.message);
    reset();
    setMsg("Enseignement enregistré.");
    await load();
  }

  async function toggle(t: Teaching) {
    const { error } = await supabaseBrowser().from("teachings").update({ is_published: !t.is_published }).eq("id", t.id);
    if (error) return setMsg("Modification impossible.");
    await load();
  }
  async function remove(t: Teaching) {
    if (!window.confirm("Supprimer cet enseignement ?")) return;
    const { error } = await supabaseBrowser().from("teachings").delete().eq("id", t.id);
    if (error) return setMsg("Suppression impossible.");
    await load();
  }

  const field = "mt-1 w-full rounded-lg border border-gold/30 bg-white px-4 py-3 text-ivory outline-none focus:border-gold";

  return (
    <div className="space-y-8">
      {items.length === 0 && (
        <div className="card space-y-3">
          <p>L'enseignement du 1er jour est encore dans le code du site. Importez-le pour pouvoir le modifier ici.</p>
          <button onClick={importCurrent} disabled={busy} className="btn-gold disabled:opacity-60">Importer l'enseignement actuel</button>
        </div>
      )}
      <form onSubmit={save} className="card space-y-5">
        <h2 className="text-2xl text-gold-light">{editing ? "Modifier l'enseignement" : "Ajouter un enseignement"}</h2>
        <label className="block"><span className="text-sm text-ivory/80">Repère (par exemple : 2e jour)</span>
          <input value={label} onChange={(e) => setLabel(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Titre</span>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Texte (séparez les paragraphes par une ligne vide)</span>
          <textarea required rows={10} value={body} onChange={(e) => setBody(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Titre de la déclaration (par exemple : Déclaration de foi :)</span>
          <input value={declTitle} onChange={(e) => setDeclTitle(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Texte de la déclaration (paragraphes séparés par une ligne vide)</span>
          <textarea rows={6} value={decl} onChange={(e) => setDecl(e.target.value)} className={field} /></label>
        <label className="block"><span className="text-sm text-ivory/80">Conclusion (par exemple : Amen !)</span>
          <input value={amen} onChange={(e) => setAmen(e.target.value)} className={field} /></label>
        {msg && <p className="rounded-lg bg-bordeaux/20 px-4 py-3 text-sm">{msg}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn-gold disabled:opacity-60">Enregistrer</button>
          {editing && <button type="button" onClick={reset} className="btn-outline">Annuler</button>}
        </div>
      </form>

      <div className="space-y-3">
        <h2 className="text-2xl text-gold-light">Enseignements publiés</h2>
        {items.map((t) => (
          <div key={t.id} className="card space-y-3">
            <div>
              <p className="eyebrow">{t.day_label ?? ""}</p>
              <p className="text-lg text-gold-light">{t.title}</p>
              <p className={"text-sm font-semibold " + (t.is_published ? "text-gold-dark" : "text-ivory/60")}>{t.is_published ? "● Visible sur le site" : "Masqué"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => edit(t)} className="btn-outline px-4 py-2 text-xs">Modifier</button>
              <button onClick={() => toggle(t)} className="btn-outline px-4 py-2 text-xs">{t.is_published ? "Masquer" : "Afficher"}</button>
              <button onClick={() => remove(t)} className="btn-outline px-4 py-2 text-xs">Supprimer</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
