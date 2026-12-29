"use client";

import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

const supabase = createBrowserClient(
  "https://wjxioxggqqtkwgmajfhz.supabase.co",
  "sb_publishable_iHxnpl4gnlhVO2J5rjMyYg__4-VS3e4"
);

export default function AjoutMp3() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [rights, setRights] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!file || !title.trim() || !rights) {
      setMessage("Choisis un fichier, écris le titre et coche la case.");
      return;
    }
    const ext = file.name.trim().split(".").pop()?.toLowerCase();
    if (ext !== "mp3" && ext !== "wav") {
      setMessage("Choisis un fichier MP3 ou WAV.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setMessage("Fichier trop gros (50 Mo maximum).");
      return;
    }
    setBusy(true);
    try {
      setMessage("1/3 : lecture du fichier...");
      let content: ArrayBuffer;
      try {
        content = await file.arrayBuffer();
      } catch {
        setMessage("Le téléphone n'arrive pas à lire ce fichier. Télécharge-le d'abord sur le téléphone.");
        return;
      }
      if (content.byteLength === 0) {
        setMessage("Ce fichier est vide. Télécharge-le d'abord sur le téléphone.");
        return;
      }

      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        setMessage("Connecte-toi d'abord sur la page Connexion.");
        return;
      }

      const size = (content.byteLength / 1048576).toFixed(1);
      let path = "";
      let problem = "";
      for (let i = 1; i <= 3; i++) {
        setMessage(`2/3 : envoi de ${size} Mo, essai ${i} sur 3. Garde la page ouverte.`);
        const target = `national/musique/${Date.now()}.${ext}`;
        const upload = await supabase.storage.from("media").upload(target, content, {
          contentType: ext === "mp3" ? "audio/mpeg" : "audio/wav",
        });
        if (!upload.error) {
          path = target;
          break;
        }
        problem = upload.error.message;
      }
      if (!path) {
        setMessage(`Envoi impossible (${size} Mo) : ${problem}. Essaie en Wi-Fi.`);
        return;
      }

      setMessage("3/3 : enregistrement...");
      const insert = await supabase.from("tracks").insert({
        title: title.trim(),
        audio_path: path,
        rights_confirmed: true,
        is_published: true,
        created_by: data.user.id,
      });
      setMessage(
        insert.error
          ? "Erreur base : " + insert.error.message
          : "Chanson ajoutée. Va voir CEN MUSIC."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: 16, display: "grid", gap: 16 }}>
      <h1>Ajouter une chanson (version 3)</h1>
      <input placeholder="Titre" value={title}
        onChange={(e) => setTitle(e.target.value)}
        style={{ border: "1px solid #999", padding: 12, borderRadius: 8 }} />
      <input type="file"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <label>
        <input type="checkbox" checked={rights}
          onChange={(e) => setRights(e.target.checked)} />{" "}
        Nous avons le droit de diffuser cette chanson.
      </label>
      <button onClick={send} disabled={busy}
        style={{ background: "#5B21B6", color: "white", padding: 14, borderRadius: 8 }}>
        {busy ? "Patiente..." : "Ajouter"}
      </button>
      <p>{message}</p>
    </main>
  );
}
