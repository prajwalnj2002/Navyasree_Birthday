import * as THREE from "three";
import type { ClipId } from "@/data/speech";

/**
 * Hand gestures for the right arm (the left hand stays in the pocket). Each gesture is described by
 * the directions of the upper arm, forearm, fingers and palm in model space (-x = his right side).
 * The joint positions match scripts/rig-host.mjs.
 */
export type Gesture = "wave" | "welcome" | "explain" | "present" | "point" | "cheer";
type V3 = [number, number, number];
type Spec = { upper: V3; fore: V3; fingers: V3; palm: V3; hand: "HandOpen" | "HandPoint" };

const SPECS: Record<Gesture, Spec> = {
  wave: { upper: [-0.46, -0.88, 0.14], fore: [-0.34, 0.93, 0.14], fingers: [-0.2, 0.98, 0.05], palm: [0, 0, 1], hand: "HandOpen" },
  welcome: { upper: [-0.34, -0.92, 0.18], fore: [-0.56, 0.1, 0.82], fingers: [-0.58, 0.18, 0.79], palm: [0, 1, 0.15], hand: "HandOpen" },
  explain: { upper: [-0.28, -0.94, 0.18], fore: [-0.2, 0.3, 0.93], fingers: [-0.18, 0.42, 0.89], palm: [0.7, 0.65, -0.15], hand: "HandOpen" },
  present: { upper: [-0.42, -0.89, 0.16], fore: [-0.82, 0.28, 0.5], fingers: [-0.86, 0.2, 0.47], palm: [0, 0.6, 0.8], hand: "HandOpen" },
  point: { upper: [-0.4, -0.9, 0.18], fore: [0.22, 0.12, 0.97], fingers: [0.06, -0.82, 0.57], palm: [0.75, -0.2, -0.6], hand: "HandPoint" },
  cheer: { upper: [-0.52, -0.82, 0.24], fore: [-0.3, 0.95, 0.1], fingers: [-0.2, 0.98, 0.05], palm: [0.2, 0, 1], hand: "HandOpen" },
};

/** What the right hand does during each spoken sentence. null = hand resting in the pocket. */
export const SCRIPT: Record<ClipId, (Gesture | null)[]> = {
  // hello, "one small thing", earphones, "more special!", "let's get started", the sliders, the way onward
  welcome: ["wave", "explain", null, "cheer", "cheer", "explain", "present"],
  birthday: ["cheer", "explain", "present", "welcome"],
  childhood: ["present", "welcome"],
  growing: ["explain", "present"],
  portraits: ["explain", "present", "point"],
  celebrations: ["cheer", "welcome"],
  travel: ["cheer", "point"],
  wishes: ["explain", "welcome", null, "present"],
  future: ["present", "explain", null, "welcome"],
  closing: ["cheer", "welcome", "explain", "point"],
  surprise: ["wave", "explain", "welcome", "explain", "present"],
  ending: [null, null, null], // spoken after the video, while he is off stage
};

const vec = (v: V3) => new THREE.Vector3(...v).normalize();
const SHOULDER: V3 = [-0.118, 0.915, -0.028], ELBOW: V3 = [-0.162, 0.755, -0.042], WRIST: V3 = [-0.1305, 0.61, 0.0235];
const between = (a: V3, b: V3) => new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
const UPPER0 = between(SHOULDER, ELBOW), FORE0 = between(ELBOW, WRIST);
function basis(fingers: THREE.Vector3, palm: THREE.Vector3) {
  const n = palm.clone().addScaledVector(fingers, -palm.dot(fingers)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(fingers, n, new THREE.Vector3().crossVectors(fingers, n)));
}
const HAND0_INVERSE = basis(FORE0, new THREE.Vector3(1, 0, 0)).invert();

export type ArmTarget = { upper: THREE.Quaternion; fore: THREE.Quaternion; hand: THREE.Quaternion; mesh: Spec["hand"] };

/** The free arm leaves the pocket and swings while he walks on. `swing` runs from -1 (back) to 1 (forward). */
export function walkingArm(swing: number): ArmTarget {
  return solve([-0.3, -0.95, 0.3 * swing - 0.04], [-0.2, -0.95, 0.42 * swing + 0.12], [-0.16, -0.96, 0.4 * swing + 0.14], [1, 0, 0], "HandOpen");
}

/** Local bone rotations for a gesture at time t (seconds). `amount` damps the movement for reduced motion. */
export function armTarget(gesture: Gesture, t: number, amount: number): ArmTarget {
  const s = SPECS[gesture];
  const upper = [...s.upper] as V3, fore = [...s.fore] as V3, fingers = [...s.fingers] as V3;
  const swing = (v: V3, axis: 0 | 1 | 2, by: number) => { v[axis] += by * amount; };
  if (gesture === "wave") { const w = Math.sin(t * 8.5); swing(fore, 0, 0.22 * w); swing(fingers, 0, 0.42 * w); }
  if (gesture === "explain") { const w = Math.sin(t * 3.3); swing(fore, 1, 0.14 * w); swing(fingers, 1, 0.18 * w); swing(fore, 0, 0.09 * Math.sin(t * 1.9)); }
  if (gesture === "welcome" || gesture === "present") { const w = Math.sin(t * 2.1); swing(fore, 1, 0.07 * w); swing(fingers, 1, 0.1 * w); }
  if (gesture === "point") { const w = Math.max(0, Math.sin(t * 4.2)); swing(fore, 1, -0.1 * w); swing(fingers, 1, -0.12 * w); }
  if (gesture === "cheer") { const w = Math.sin(t * 6.5); swing(upper, 1, 0.08 * w); swing(fore, 1, 0.1 * w); swing(fore, 0, 0.1 * w); }

  return solve(upper, fore, fingers, s.palm, s.hand);
}

function solve(upper: V3, fore: V3, fingers: V3, palm: V3, mesh: Spec["hand"]): ArmTarget {
  const qu = new THREE.Quaternion().setFromUnitVectors(UPPER0, vec(upper));
  const qf = new THREE.Quaternion().setFromUnitVectors(FORE0.clone().applyQuaternion(qu), vec(fore)).multiply(qu);
  const qh = basis(vec(fingers), vec(palm)).multiply(HAND0_INVERSE);
  // the forearm takes part of the wrist's twist so the skin never pinches
  const rel = qf.clone().invert().multiply(qh);
  const d = FORE0.x * rel.x + FORE0.y * rel.y + FORE0.z * rel.z;
  const twist = new THREE.Quaternion(FORE0.x * d, FORE0.y * d, FORE0.z * d, rel.w).normalize();
  qf.multiply(new THREE.Quaternion().slerp(twist, 0.55));
  return { upper: qu, fore: qu.clone().invert().multiply(qf), hand: qf.clone().invert().multiply(qh), mesh };
}
