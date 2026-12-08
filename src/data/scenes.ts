import type { ClipId } from "./speech";
import type { HostState } from "@/components/host/controller";

export type SceneId = "welcome" | "birthday" | "childhood" | "growing" | "portraits" | "celebrations" | "travel" | "wishes" | "finale" | "surprise";
export type Effect = "hearts" | "petals" | "gold" | "bokeh" | "stars" | "confetti" | "fireworks" | "warm";

export type SceneConfig = {
  id: SceneId;
  speech: ClipId[];
  /** body language while the host is quiet / speaking in this scene */
  idle: HostState;
  active: HostState;
  /** where the host stands: large stage, or a small corner that appears only while he speaks */
  host: "stage" | "centre" | "corner";
  effects: Partial<Record<Effect, number>>;
  tint: string;
};

export const scenes: SceneConfig[] = [
  { id: "welcome", speech: [], idle: "greeting", active: "greeting", host: "stage", effects: { gold: 36, hearts: 8, petals: 10 },
    tint: "radial-gradient(120% 90% at 70% 20%, rgba(91,11,31,.45), rgba(13,7,16,.88) 70%)" },
  { id: "birthday", speech: ["birthday"], idle: "idle", active: "presenting", host: "stage", effects: { hearts: 18, petals: 18, gold: 30 },
    tint: "radial-gradient(100% 80% at 30% 30%, rgba(163,17,47,.55), rgba(20,6,16,.82) 75%)" },
  { id: "childhood", speech: ["childhood"], idle: "idle", active: "talking", host: "corner", effects: { warm: 26, petals: 7 },
    tint: "linear-gradient(180deg, rgba(94,58,24,.62), rgba(40,22,14,.82))" },
  { id: "growing", speech: ["growing"], idle: "idle", active: "talking", host: "corner", effects: { bokeh: 16 },
    tint: "linear-gradient(180deg, rgba(18,40,72,.72), rgba(10,16,34,.86))" },
  { id: "portraits", speech: ["portraits"], idle: "idle", active: "presenting", host: "corner", effects: { petals: 12, bokeh: 14, hearts: 5 },
    tint: "linear-gradient(160deg, rgba(64,14,46,.7), rgba(13,7,16,.9))" },
  { id: "celebrations", speech: ["celebrations"], idle: "idle", active: "celebrating", host: "corner", effects: { confetti: 22, petals: 8, gold: 12 },
    tint: "linear-gradient(180deg, rgba(122,52,8,.6), rgba(74,8,30,.82))" },
  { id: "travel", speech: ["travel"], idle: "idle", active: "talking", host: "corner", effects: { bokeh: 10, stars: 36 },
    tint: "linear-gradient(180deg, rgba(6,62,70,.7), rgba(5,20,32,.9))" },
  { id: "wishes", speech: ["wishes", "future"], idle: "idle", active: "presenting", host: "stage", effects: { hearts: 14, petals: 12, gold: 24 },
    tint: "radial-gradient(100% 90% at 60% 40%, rgba(120,24,52,.55), rgba(24,10,22,.86) 75%)" },
  { id: "finale", speech: ["closing"], idle: "ending", active: "celebrating", host: "stage", effects: { fireworks: 1, confetti: 26, hearts: 12, petals: 14, stars: 50, gold: 24 },
    tint: "radial-gradient(110% 90% at 50% 10%, rgba(126,74,12,.5), rgba(18,6,14,.88) 70%)" },
  { id: "surprise", speech: ["surprise"], idle: "idle", active: "presenting", host: "centre", effects: { petals: 14, hearts: 12, gold: 16 },
    tint: "radial-gradient(80% 70% at 50% 40%, rgba(110,8,30,.55), rgba(8,3,8,.94) 78%)" },
];

export const sceneById = Object.fromEntries(scenes.map((s) => [s.id, s])) as Record<SceneId, SceneConfig>;

/** The visitor-facing chapters of "Her Story". The welcome chapter covers the two opening scenes. */
export const chapters: { title: string; scenes: SceneId[] }[] = [
  { title: "Welcome", scenes: ["welcome", "birthday"] },
  { title: "Little Beginnings", scenes: ["childhood"] },
  { title: "Growing Years", scenes: ["growing"] },
  { title: "Beautiful Portraits", scenes: ["portraits"] },
  { title: "Special Moments", scenes: ["celebrations"] },
  { title: "Adventures", scenes: ["travel"] },
  { title: "Wishes for Tomorrow", scenes: ["wishes"] },
  { title: "Grand Celebration", scenes: ["finale"] },
  { title: "Cinematic Surprise", scenes: ["surprise"] },
];
