"use client";

import { useEffect, useRef } from "react";
import { usePlayer } from "@/lib/player";
import { supabaseBrowser } from "@/lib/supabase";

export default function Compteur() {
  const p = usePlayer();
  const s = useRef({ id: "", last: 0, heard: 0, done: false });
  const id = p.queue[p.index]?.id ?? "";

  useEffect(() => {
    const c = s.current;
    // Nouveau titre, ou répétition du même titre : on repart de zéro.
    if (c.id !== id || (c.done && p.time < 1)) {
      s.current = { id, last: p.time, heard: 0, done: false };
      return;
    }
    const delta = p.time - c.last;
    c.last = p.time;
    if (p.playing && delta > 0 && delta < 2) c.heard += delta;
    const needed = p.duration > 0 ? Math.min(30, p.duration / 2) : 30;
    if (id && !c.done && c.heard >= needed) {
      c.done = true;
      supabaseBrowser().rpc("record_play", { p_track: id }).then(() => {});
    }
  }, [id, p.time, p.playing, p.duration]);

  return null;
}
