import welcome from "./voice/welcome.json";
import birthday from "./voice/birthday.json";

export type Clip = {
  duration: number;
  sentences: { text: string; start: number; end: number }[];
  /** [time in seconds, Rhubarb mouth shape] */
  cues: (string | number)[][];
  audio: string;
};

export type ClipId =
  | "welcome" | "birthday" | "childhood" | "growing" | "portraits"
  | "celebrations" | "travel" | "wishes" | "future" | "closing" | "surprise" | "ending";

/** The opening clips ship with the page so they can start inside the visitor's first tap. */
export const preloaded: Partial<Record<ClipId, Clip>> = { welcome, birthday };

export const loaders: Record<ClipId, () => Promise<Clip>> = {
  welcome: async () => welcome,
  birthday: async () => birthday,
  childhood: () => import("./voice/childhood.json").then((m) => m.default),
  growing: () => import("./voice/growing.json").then((m) => m.default),
  portraits: () => import("./voice/portraits.json").then((m) => m.default),
  celebrations: () => import("./voice/celebrations.json").then((m) => m.default),
  travel: () => import("./voice/travel.json").then((m) => m.default),
  wishes: () => import("./voice/wishes.json").then((m) => m.default),
  future: () => import("./voice/future.json").then((m) => m.default),
  closing: () => import("./voice/closing.json").then((m) => m.default),
  surprise: () => import("./voice/surprise.json").then((m) => m.default),
  ending: () => import("./voice/ending.json").then((m) => m.default),
};
