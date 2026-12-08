/**
 * The one place that owns the background music. It starts with the visitor's first interaction, keeps its
 * position across scenes, dips under the host's voice and fades away during the cinematic video.
 */
import { MUSIC } from "./assets";
import { prepare, setLevel } from "./audioLevel";
import { speech } from "./speechStore";

export type Sound = {
  /** true once the music has been allowed to start by a tap or click */
  started: boolean;
  paused: boolean;
  muted: boolean;
  /** background music, 0–1 (linear gain) */
  music: number;
  /** host narration, 0–1 */
  voice: number;
  missing: boolean;
  /** the browser refused to start the music on its own; it needs a tap */
  blocked: boolean;
};

/** The music never stops for the host: it only dips to this share of the chosen level (30% becomes 18%). */
const DUCK = 0.6;
/** The recording ends with three seconds of silence, so the loop turns round just before it. */
const LOOP_END = 131.4;
const TICK = 60;
const KEY = "navya-audio-v2";
const defaults: Sound = { started: false, paused: false, muted: false, music: 0.3, voice: 0.8, missing: false, blocked: false };

let state = defaults;
let loaded = false;
let el: HTMLAudioElement | null = null;
let level = 0;
let cinema = false;
let quietSince = 0;
let looped = false;
let last = 0;
const listeners = new Set<() => void>();
const clamp = (v: unknown, fallback: number) => (typeof v === "number" && v >= 0 && v <= 1 ? v : fallback);

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    // only the two levels are remembered: a pause or mute from an earlier visit must not leave a new one silent
    if (saved) state = { ...state, music: clamp(saved.music, 0.3), voice: clamp(saved.voice, 0.8) };
  } catch { /* storage unavailable */ }
  speech.setVolume(state.voice);
}

function set(patch: Partial<Sound>) {
  state = { ...state, ...patch };
  try {
    const { music, voice } = state;
    localStorage.setItem(KEY, JSON.stringify({ music, voice }));
  } catch { /* storage unavailable */ }
  listeners.forEach((l) => l());
}

function element() {
  if (el) return el;
  el = new Audio(MUSIC);
  el.loop = true;
  el.preload = "auto";
  el.dataset.role = "music";
  el.addEventListener("error", () => set({ missing: true, started: false }));
  window.setInterval(tick, TICK);
  (window as unknown as { __music?: HTMLAudioElement }).__music = el; // read by automated tests
  return el;
}

function tick() {
  if (!el || !state.started) return;
  const now = performance.now();
  const dt = Math.min(0.5, (now - (last || now - TICK)) / 1000); // time based, so slow devices fade at the same speed
  last = now;
  const status = speech.get().status;
  const talking = status === "playing" || status === "loading";
  if (talking) quietSince = now + 700; // hold the dip across the short gap between two messages
  const wanted = state.paused || state.muted || cinema || document.hidden ? 0 : state.music * (talking || now < quietSince ? DUCK : 1);
  // dips quickly enough to clear the first word, returns gently
  level += (wanted - level) * (1 - Math.exp(-dt * (wanted < level ? 6 : 2.6)));
  if (Math.abs(wanted - level) < 0.004) level = wanted;

  const t = el.currentTime;
  if (t >= LOOP_END) { el.currentTime = 0; looped = true; }
  const edge = Math.max(0, Math.min(1, (LOOP_END - t) / 1.6, looped ? t / 1.2 + 0.1 : 1));
  setLevel(el, level * edge);
  el.muted = state.muted;

  const rest = state.paused || document.hidden || (cinema && level === 0);
  if (rest && level === 0 && !el.paused) el.pause();
  else if (!rest && el.paused) el.play().catch(() => {});
}

/** Starts the music inside the current tap or click. Safe to call repeatedly. */
function unlock() {
  load();
  const a = element();
  prepare(a);
  if (state.started || state.paused) return;
  setLevel(a, 0);
  a.play().then(() => set({ started: true, missing: false, blocked: false })).catch(() => {});
}

/** Tries to start the music as the page opens. Only a play() the browser really accepts counts as started. */
function autostart() {
  load();
  if (state.started || state.paused) return;
  const a = element();
  // asked for at a faintly audible level, so success means sound is truly allowed; the level then fades up
  if (!state.muted) setLevel(a, 0.02);
  level = state.muted ? 0 : 0.02;
  a.play().then(() => set({ started: true, missing: false, blocked: false }))
    .catch((e: unknown) => { if ((e as Error)?.name === "NotAllowedError") set({ blocked: true }); });
}

/** Starts the recording again from the beginning, for a replay of the whole celebration. Call inside the click. */
function restart() {
  load();
  const a = element();
  prepare(a);
  cinema = false;
  level = 0;
  looped = false;
  a.currentTime = 0;
  setLevel(a, 0);
  if (!state.paused) a.play().then(() => set({ started: true, missing: false })).catch(() => {});
}

export const audio = {
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  get() { load(); return state; },
  getServer: () => defaults,
  unlock,
  autostart,
  restart,
  play() { set({ paused: false, muted: false }); if (!state.started) unlock(); else { prepare(element()); void element().play().catch(() => {}); } },
  pause() { set({ paused: true }); },
  setMuted(muted: boolean) { set({ muted }); if (!muted) unlock(); },
  setMusic(music: number) { set({ music, muted: false }); },
  setVoice(voice: number) { set({ voice }); speech.setVolume(voice); },
  /** true while the cinematic video has the room to itself */
  setCinema(open: boolean) { cinema = open; },
};
