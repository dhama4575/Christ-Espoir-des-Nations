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
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "mp3" && ext !== "wav") {
      setMessage("Choisis un fichier MP3 ou WAV.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setMessage("Fichier trop gros (50 Mo maximum).");
      return;
    }

    setBusy(true);
    setMessage("Envoi en cours...");

    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      setMessage("Connecte-toi d'abord sur la page Connexion.");
      setBusy(false);
      return;
    }

    const path = `national/musique/${Date.now()}.${ext}`;
    const upload = await supabase.storage.from("media").upload(path, file, {
      contentType: ext === "mp3" ? "audio/mpeg" : "audio/wav",
    });
    if (upload.error) {
      setMessage("Erreur fichier : " + upload.error.message);
      setBusy(false);
      return;
    }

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
    setBusy(false);
  }

  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: 16, display: "grid", gap: 16 }}>
      <h1>Ajouter une chanson</h1>
      <input placeholder="Titre" value={title}
        onChange={(e) => setTitle(e.target.value)}
        style={{ border: "1px solid #999", padding: 12, borderRadius: 8 }} />
      <input type="file" accept="audio/*,.mp3,.wav"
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
