"use client";

import { useSyncExternalStore } from "react";

export type PTrack = { id: string; title: string; artist: string | null; audio_url: string; cover_url: string | null; album: string | null };
type Repeat = "off" | "all" | "one";
type State = {
  queue: PTrack[]; index: number; playing: boolean; loading: boolean; error: boolean;
  time: number; duration: number; volume: number; muted: boolean; shuffle: boolean; repeat: Repeat;
};

const initial: State = { queue: [], index: -1, playing: false, loading: false, error: false, time: 0, duration: 0, volume: 1, muted: false, shuffle: false, repeat: "off" };
let state = initial;
let audio: HTMLAudioElement | null = null;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

// Un seul élément audio, placé hors des pages : il survit à la navigation.
function element(): HTMLAudioElement {
  if (audio) return audio;
  const a = document.createElement("audio");
  a.preload = "none";
  a.addEventListener("play", () => set({ playing: true }));
  a.addEventListener("pause", () => set({ playing: false }));
  a.addEventListener("waiting", () => set({ loading: true }));
  a.addEventListener("playing", () => set({ loading: false, error: false }));
  a.addEventListener("timeupdate", () => set({ time: a.currentTime }));
  a.addEventListener("durationchange", () => set({ duration: isFinite(a.duration) ? a.duration : 0 }));
  a.addEventListener("error", () => set({ error: true, loading: false, playing: false }));
  a.addEventListener("ended", () => next(true));
  document.body.appendChild(a);
  audio = a;
  return a;
}

function start() {
  element().play().catch(() => set({ playing: false, loading: false }));
}

function load(index: number) {
  const t = state.queue[index];
  if (!t) return;
  const a = element();
  set({ index, time: 0, duration: 0, loading: true, error: false });
  a.src = t.audio_url;
  start();
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.title, artist: t.artist ?? "CEN MUSIC", album: t.album ?? "Christ Espoir des Nations",
      artwork: t.cover_url ? [{ src: t.cover_url }] : [],
    });
    navigator.mediaSession.setActionHandler("play", start);
    navigator.mediaSession.setActionHandler("pause", () => element().pause());
    navigator.mediaSession.setActionHandler("previoustrack", prev);
    navigator.mediaSession.setActionHandler("nexttrack", () => next(false));
  }
}

export function playQueue(list: PTrack[], id: string) {
  if (state.queue[state.index]?.id === id) {
    set({ queue: list, index: Math.max(0, list.findIndex((t) => t.id === id)) });
    return toggle();
  }
  set({ queue: list });
  load(list.findIndex((t) => t.id === id));
}

export function jump(index: number) {
  load(index);
}

export function toggle() {
  if (state.index < 0) return;
  const a = element();
  if (state.error) return load(state.index);
  if (a.paused) start();
  else a.pause();
}

export function next(auto: boolean) {
  const { queue, index, repeat, shuffle } = state;
  if (!queue.length) return;
  const a = element();
  if (auto && repeat === "one") {
    a.currentTime = 0;
    return start();
  }
  if (shuffle && queue.length > 1) return load((index + 1 + Math.floor(Math.random() * (queue.length - 1))) % queue.length);
  if (auto && repeat === "off" && index === queue.length - 1) return set({ playing: false });
  load((index + 1) % queue.length);
}

export function prev() {
  const a = element();
  if (a.currentTime > 3 || state.queue.length < 2) a.currentTime = 0;
  else load((state.index - 1 + state.queue.length) % state.queue.length);
}

export function seek(time: number) {
  element().currentTime = time;
  set({ time });
}

export function setVolume(volume: number) {
  element().volume = volume;
  element().muted = false;
  set({ volume, muted: false });
}

export function toggleMute() {
  element().muted = !state.muted;
  set({ muted: !state.muted });
}

export function toggleShuffle() {
  set({ shuffle: !state.shuffle });
}

export function cycleRepeat() {
  set({ repeat: state.repeat === "off" ? "all" : state.repeat === "all" ? "one" : "off" });
}

export function close() {
  element().pause();
  element().removeAttribute("src");
  set({ queue: [], index: -1, time: 0, duration: 0, error: false, loading: false });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function usePlayer() {
  return useSyncExternalStore(subscribe, () => state, () => initial);
}
