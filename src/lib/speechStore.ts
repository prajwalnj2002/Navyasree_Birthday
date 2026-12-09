import { loaders, preloaded, type Clip, type ClipId } from "@/data/speech";
import { prepare, setLevel } from "./audioLevel";

export type SpeechStatus = "idle" | "loading" | "playing" | "paused" | "blocked";
export type SpeechState = {
  status: SpeechStatus;
  clip: ClipId | null;
  sentence: number;
  sentences: string[];
  muted: boolean;
  /** ids of clips that have played to the end since the last reset */
  finished: ClipId[];
};

const initial: SpeechState = { status: "idle", clip: null, sentence: 0, sentences: [], muted: false, finished: [] };

let state = initial;
let audio: HTMLAudioElement | null = null;
let data: Clip | null = null;
let queue: ClipId[] = [];
let token = 0;
let volume = 0.8;
/** the visitor pressed pause while the next message was still getting ready */
let held = false;
let primed = false;
let priming = false;
/** a few milliseconds of silence, used to earn playback permission inside a tap */
const SILENCE = "data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACA" + "gICA".repeat(53);
const listeners = new Set<() => void>();
const cache: Partial<Record<ClipId, Clip>> = { ...preloaded };

function set(patch: Partial<SpeechState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function element() {
  if (audio) return audio;
  // A single element means the host can never talk over himself.
  audio = new Audio();
  audio.preload = "auto";
  audio.addEventListener("timeupdate", () => {
    if (!data || !audio) return;
    const t = audio.currentTime;
    let i = 0;
    data.sentences.forEach((s, k) => { if (t >= s.start - 0.05) i = k; });
    if (i !== state.sentence) set({ sentence: i });
  });
  audio.addEventListener("playing", () => { if (priming) return; if (held) audio!.pause(); else set({ status: "playing" }); });
  audio.addEventListener("pause", () => { if (!audio!.ended && state.status === "playing") set({ status: "paused" }); });
  audio.addEventListener("ended", () => {
    if (!data) return;
    const done = state.clip;
    set({ status: "idle", finished: done ? [...state.finished.filter((c) => c !== done), done] : state.finished });
    const next = queue.shift();
    if (next) void start(next);
  });
  return audio;
}

function run(id: ClipId, clip: Clip) {
  const a = element();
  priming = false;
  data = clip;
  set({ clip: id, sentence: 0, sentences: clip.sentences.map((s) => s.text), status: "loading", finished: state.finished.filter((c) => c !== id) });
  a.src = clip.audio;
  a.muted = state.muted;
  setLevel(a, volume);
  if (held) return set({ status: "paused" });
  resume(a);
}

function resume(a: HTMLAudioElement) {
  const mine = token;
  // a refusal means the browser blocked sound; an interruption by our own pause does not count
  a.play().catch(() => { if (mine === token && !held) set({ status: "blocked" }); });
}

function start(id: ClipId) {
  const mine = ++token;
  prepare(element()); // inside the tap when there is one
  held = false;
  data = null;
  const ready = cache[id];
  // synchronous when cached, so the call stays inside the user's tap (iOS Safari)
  if (ready) return run(id, ready);
  set({ clip: id, status: "loading", sentences: [], sentence: 0 });
  // one quiet retry: a chunk that failed on a weak mobile connection must not cost the chapter its narration
  const fetchClip = () => loaders[id]().catch(() => new Promise<Clip>((resolve) => setTimeout(resolve, 800)).then(() => loaders[id]()));
  return fetchClip().then((clip) => { cache[id] = clip; if (mine === token) run(id, clip); })
    .catch(() => { if (mine === token) { held = false; set({ status: "idle" }); } });
}

export const speech = {
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  get: () => state,
  getServer: () => initial,
  /** Replaces whatever is queued and starts now. */
  play(ids: ClipId[]) {
    if (!ids.length) return;
    queue = ids.slice(1);
    void start(ids[0]);
  },
  /** Waits for the current sentence to finish instead of cutting the host off. */
  enqueue(ids: ClipId[]) {
    if (state.status === "idle") speech.play(ids);
    else queue = [...ids];
  },
  clearQueue() { queue = []; },
  toggle() {
    const a = element();
    if (state.status === "playing" || state.status === "loading") {
      // also covers the short gap between two messages, without losing the ones still waiting
      held = true;
      a.pause();
      set({ status: "paused" });
    } else if (state.status === "paused" || state.status === "blocked") {
      held = false;
      if (!data) return set({ status: "loading" }); // still downloading: it starts by itself when it arrives
      set({ status: "loading" });
      prepare(a);
      a.muted = state.muted;
      resume(a);
    } else if (state.clip) speech.play([state.clip]);
  },
  /** Call inside a tap: lets a message that is due later start by itself, also on iPhone. */
  prime() {
    if (primed || state.status !== "idle") return;
    primed = true;
    priming = true;
    const a = element();
    prepare(a);
    a.muted = true;
    a.src = SILENCE;
    a.play().catch(() => { primed = false; }).finally(() => { if (priming) { priming = false; a.pause(); a.muted = state.muted; } });
  },
  replay() { if (state.clip) speech.play([state.clip]); },
  setVolume(v: number) { volume = v; if (audio) setLevel(audio, v); },
  setMuted(muted: boolean) { if (audio) audio.muted = muted; set({ muted }); },
  stop() {
    token++;
    held = false;
    queue = [];
    audio?.pause();
    data = null;
    set({ status: "idle", clip: null, sentences: [], sentence: 0 });
  },
  reset() { speech.stop(); set({ finished: [] }); },
  /** Mouth shape at the current audio position; "X" (rest) whenever nothing is audible. */
  mouthShape(): string {
    if (state.status !== "playing" || !audio || !data || audio.paused) return "X";
    const t = audio.currentTime + 0.04;
    const c = data.cues;
    let lo = 0, hi = c.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if ((c[m][0] as number) <= t) lo = m; else hi = m - 1; }
    return c.length ? (c[lo][1] as string) : "X";
  },
};
