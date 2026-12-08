export type HostState = "idle" | "walking" | "greeting" | "talking" | "presenting" | "celebrating" | "ending";
export const BONES = ["Hips", "Spine", "Chest", "Neck", "Head", "ShoulderL", "ShoulderR", "ThighL", "ShinL", "ThighR", "ShinR"] as const;
export type BoneName = (typeof BONES)[number];
export type Pose = {
  bones: Record<BoneName, [number, number, number]>;
  yaw: number; lift: number; slide: number; smile: number; brow: number;
};

const zero = (): Pose => ({
  bones: Object.fromEntries(BONES.map((b) => [b, [0, 0, 0]])) as Pose["bones"],
  yaw: 0, lift: 0, slide: 0, smile: 0.12, brow: 0,
});

export type PoseInput = { t: number; since: number; speaking: boolean; sentence: number; look: { x: number; y: number }; calm: boolean };

/**
 * Procedural body language for the custom rig. x = pitch (+ looks down), y = turn, z = tilt.
 * Right-arm gestures live in gestures.ts; the walk-in is applied by HostModel.
 */
export function poseFor(state: HostState, i: PoseInput): Pose {
  const p = zero();
  const b = p.bones;
  const k = i.calm ? 0.3 : 1;
  const t = i.t;
  // breathing, weight shift and slow drifting attention (incommensurate periods, so it never visibly loops)
  const breath = Math.sin(t * 1.7);
  b.Chest[0] = -0.012 * breath * k;
  b.ShoulderL[2] = 0.014 * breath * k;
  b.ShoulderR[2] = -0.014 * breath * k;
  b.Hips[2] = 0.007 * Math.sin(t * 0.37) * k;
  b.Spine[2] = -0.008 * Math.sin(t * 0.37 + 0.4) * k;
  b.Head[1] = (0.05 * Math.sin(t * 0.43) + 0.03 * Math.sin(t * 1.13)) * k;
  b.Head[2] = 0.018 * Math.sin(t * 0.61) * k;
  // look towards the visitor's pointer
  b.Neck[1] += i.look.x * 0.12;
  b.Head[1] += i.look.x * 0.16;
  b.Head[0] += i.look.y * 0.09;

  if (i.speaking) {
    const side = i.sentence % 2 ? 1 : -1;
    b.Head[0] += (0.035 * Math.sin(t * 3.1) + 0.02 * Math.sin(t * 5.3)) * k;
    b.Head[2] += 0.035 * side * Math.sin(t * 1.4) * k;
    b.Chest[1] += 0.045 * side * k;
    b.ShoulderL[2] += 0.025 * Math.max(0, Math.sin(t * 2.2)) * k;
    b.ShoulderR[2] -= 0.025 * Math.max(0, Math.sin(t * 2.2 + 2)) * k;
    p.brow = Math.max(0, Math.sin(t * 1.9 + i.sentence)) * 0.55;
    p.smile = 0.18;
  }

  const bump = (from: number, len: number) => (i.since > from && i.since < from + len ? Math.sin(((i.since - from) / len) * Math.PI) : 0);

  switch (state) {
    case "walking":
      p.smile = 0.35; break;
    case "greeting": {
      const bow = bump(0.35, 1.7) * k;
      b.Spine[0] += 0.11 * bow; b.Chest[0] += 0.08 * bow; b.Head[0] += 0.13 * bow;
      b.ShoulderL[2] += 0.07 * bump(1.9, 1.1) * k; b.ShoulderR[2] -= 0.07 * bump(1.9, 1.1) * k;
      p.smile = 0.75; p.brow = Math.max(p.brow, bump(0.2, 1.4));
      break;
    }
    case "talking": p.smile = Math.max(p.smile, 0.25); break;
    case "presenting": {
      // turn the body and eyes towards the content (left of the host), then back to the visitor
      const toward = i.speaking && i.sentence % 3 === 1 ? 1 : 0.3;
      p.yaw = -0.2 * toward;
      b.Neck[1] -= 0.1 * toward; b.Head[1] -= 0.13 * toward; b.Head[0] -= 0.025 * toward;
      b.ShoulderL[2] += 0.05 * toward * k;
      p.smile = 0.35;
      break;
    }
    case "celebrating": {
      const hop = Math.pow(Math.abs(Math.sin(t * 3.4)), 2) * (i.since < 3.2 ? 1 : 0.2) * k;
      p.lift = 0.018 * hop;
      b.Chest[0] -= 0.035 * hop;
      b.ShoulderL[2] += 0.1 * hop; b.ShoulderR[2] -= 0.1 * hop;
      b.Head[2] += 0.07 * Math.sin(t * 2.1) * k; b.Head[0] -= 0.05;
      p.smile = 0.9; p.brow = Math.max(p.brow, 0.5);
      break;
    }
    case "ending": {
      const bow = bump(0.5, 2.2) * k;
      b.Spine[0] += 0.08 * bow; b.Head[0] += 0.1 * bow;
      p.smile = 0.8; break;
    }
  }
  return p;
}
