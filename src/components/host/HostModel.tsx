"use client";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { HOST_MODEL } from "@/lib/assets";
import { applyFaceShader, createFaceUniforms } from "@/lib/faceShader";
import { speech } from "@/lib/speechStore";
import { VISEMES } from "@/lib/visemes";
import { BONES, poseFor, type HostState } from "./controller";
import { armTarget, SCRIPT, walkingArm, type Gesture } from "./gestures";

export type Framing = "full" | "centre" | "corner";
/** visible height range of the model for each camera framing, the half-width that must always fit, and the horizontal aim */
// widths allow for the outstretched right hand, which reaches about 0.48 to his side
const FRAMES: Record<Framing, [number, number, number, number]> = { full: [-0.065, 1.23, 0.4, -0.12], centre: [-0.065, 1.23, 0.53, -0.04], corner: [0.52, 1.21, 0.39, -0.14] };
const ENTRANCE_SECONDS = 2.8;
const ENTRANCE_DISTANCE = 0.72;
const STEP = 0.24;
/** half the width of his body in mid-stride, kept clear of the picture edge */
const BODY_CLEARANCE = 0.3;
/** The model is built with a slight turn (about 5 degrees, towards the visitor's right). This trims it so he faces the camera squarely. */
const MODEL_LEAN = 0.09;
/** Joints added to the web version of the model. Anything missing is skipped, never assumed. */
const LEGS = ["ThighL", "ThighR", "ShinL", "ShinR"];
const ARM = ["UpperArmR", "ForearmR", "HandR"];
const ARM_MESHES = ["ArmGesture", "HandOpen", "HandPoint"];
export type HostModelProps = { state: HostState; framing: Framing; calm: boolean; look: MutableRefObject<{ x: number; y: number }>; entrance: number };

export default function HostModel({ state, framing, calm, look, entrance }: HostModelProps) {
  // meshopt-compressed (no external Draco decoder needed)
  const gltf = useGLTF(HOST_MODEL, false, true);
  const root = useRef<THREE.Group>(null);
  const uniforms = useMemo(createFaceUniforms, []);
  const { actions } = useAnimations(gltf.animations, root);
  const since = useRef({ state, at: -1 });
  const mouth = useRef({ jaw: 0, wide: 0, round: 0, teeth: 0 });
  const blink = useRef({ next: 2.2, value: 0 });
  const enter = useRef(calm ? 1 : 0);
  const walking = useRef(!calm);
  // each new value of `entrance` makes him walk on again
  useEffect(() => { enter.current = calm ? 1 : 0; }, [entrance, calm]);
  const { camera, size } = useThree();

  const rig = useMemo(() => {
    const meshes: THREE.SkinnedMesh[] = [];
    const bones: Record<string, THREE.Object3D> = {};
    const rest: THREE.Object3D[] = [];
    const arm: Record<string, THREE.Object3D> = {};
    gltf.scene.traverse((o) => {
      if ((o as THREE.SkinnedMesh).isMesh) meshes.push(o as THREE.SkinnedMesh);
      if ((o as THREE.Bone).isBone) bones[o.name] = o;
      else if (o.name.startsWith("ArmRest")) rest.push(o);
      else if (/^(ArmGesture|HandOpen|HandPoint)$/.test(o.name)) arm[o.name] = o;
    });
    const missing = Array.from(new Set([...BONES, ...ARM, ...LEGS])).filter((n) => !bones[n]);
    // gestures need the whole chain and the replacement arm; without them the resting model stays as it is
    const canGesture = ARM.every((n) => bones[n]) && ARM_MESHES.every((n) => arm[n]);
    return { meshes, bones, rest, arm, missing, canGesture };
  }, [gltf]);

  useEffect(() => {
    if (rig.missing.length) console.warn(`The host model has no ${rig.missing.join(", ")}. Those movements are skipped. Copy the current public/models/navyasree-doll-web.glb from the project package.`);
  }, [rig]);

  useEffect(() => {
    Object.values(rig.arm).forEach((o) => { o.visible = false; });
    rig.meshes.forEach((m) => {
      m.frustumCulled = false;
      if (!m.morphTargetDictionary) return; // modelled arm, hands and resting arm have no face
      applyFaceShader(m.material as THREE.MeshStandardMaterial, uniforms);
    });
  }, [rig, uniforms]);

  // If the model is ever replaced by one with its own clips named after the states, cross-fade those.
  useEffect(() => {
    const clip = actions[state] ?? actions.idle;
    clip?.reset().fadeIn(0.4).play();
    return () => { clip?.fadeOut(0.4); };
  }, [actions, state]);

  const view = useRef<{ x: number; y: number; z: number } | null>(null);
  /** whether the right arm was out on the previous frame: only then does the camera slide sideways to keep the hand in the picture */
  const armOut = useRef(false);
  const aims = useMemo(() => {
    const half = Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360);
    return Object.fromEntries(Object.entries(FRAMES).map(([key, [bottom, top, halfWidth, x]]) =>
      [key, { x, y: (top + bottom) / 2, z: Math.max((top - bottom) / 2 / half, halfWidth / half / (size.width / size.height)) }])) as Record<Framing, { x: number; y: number; z: number }>;
  }, [camera, size]);
  const arm = useRef<{ mesh: "HandOpen" | "HandPoint"; gesture: Gesture | null }>({ mesh: "HandOpen", gesture: null });
  const rest = useMemo(() => new THREE.Quaternion(), []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    if (since.current.state !== state || since.current.at < 0) since.current = { state, at: t };
    const s = speech.get();
    const speaking = s.status === "playing";
    const effective: HostState = !speaking && walking.current ? "walking" : speaking && state === "idle" ? "talking" : state;
    const pose = poseFor(effective, { t, since: t - since.current.at, speaking, sentence: s.sentence, look: look.current, calm });
    const ease = 1 - Math.exp(-dt * 5);
    // the camera eases between framings so the face and hand are readable while he talks
    const aim = aims[walking.current ? "full" : framing];
    const v = (view.current ??= { ...aim });
    const glide = calm ? 1 : 1 - Math.exp(-dt * 2.4);
    // at rest he is centred in his window; the framing's sideways offset is used only while the arm is out
    v.x += ((armOut.current ? aim.x : 0) - v.x) * (calm ? 1 - Math.exp(-dt * 2.4) : glide);
    v.y += (aim.y - v.y) * glide;
    v.z += (aim.z - v.z) * glide;
    camera.position.set(v.x, v.y, v.z);
    camera.lookAt(v.x, v.y, 0);

    for (const name of BONES) {
      const bone = rig.bones[name];
      if (!bone) continue;
      const [x, y, z] = pose.bones[name];
      bone.rotation.x += (x - bone.rotation.x) * ease;
      bone.rotation.y += (y - bone.rotation.y) * ease;
      bone.rotation.z += (z - bone.rotation.z) * ease;
    }
    // walk-on: he steps in from the side, turned the way he is going, then squares up to the visitor
    enter.current = Math.min(1, enter.current + dt / ENTRANCE_SECONDS);
    const e = enter.current;
    const done = e < 0.75 ? e / 0.875 : 1 - ((1 - e) * (1 - e)) / (0.25 * 0.875 * 2); // steady pace, soft stop
    // he starts just inside the edge of the picture, so no hand or foot is ever sliced off on the way in
    const edge = aims.full.x + aims.full.z * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360) * (size.width / size.height);
    const distance = Math.min(ENTRANCE_DISTANCE, Math.max(0.12, edge - BODY_CLEARANCE));
    const remaining = distance * (1 - done);
    const stride = Math.min(1, (1 - e) * 4, e * 8 + 0.3);
    const phase = ((distance - remaining) / STEP) * Math.PI;
    walking.current = e < 0.9;
    if (e < 1) {
      const swing = (name: string, angle: number) => { const bone = rig.bones[name]; if (bone) bone.rotation.x = angle * stride; };
      swing("ThighL", -0.3 * Math.sin(phase));
      swing("ThighR", 0.3 * Math.sin(phase));
      swing("ShinL", 0.45 * Math.max(0, Math.cos(phase)));
      swing("ShinR", 0.45 * Math.max(0, -Math.cos(phase)));
    }
    const g = root.current!;
    const heading = -1.05 * Math.min(1, (1 - e) * 3.2);
    // face the camera itself: the framings place the camera to one side of him, so turn him towards it
    const faceCamera = Math.atan2(camera.position.x - remaining, camera.position.z) - MODEL_LEAN;
    g.rotation.y += (pose.yaw + heading + faceCamera - g.rotation.y) * Math.min(1, ease * (e < 1 ? 3 : 1));
    g.position.x = remaining;
    // weight moves from one leg to the other with each step
    const sway = e < 1 ? 0.035 * Math.sin(phase) * stride : 0;
    g.rotation.z += (sway - g.rotation.z) * Math.min(1, ease * 3);
    const bob = e < 1 ? 0.009 * Math.abs(Math.cos(phase)) * stride : 0;
    g.position.y += (pose.lift + bob - g.position.y) * Math.min(1, ease * 3);

    // right hand: follows the script of the sentence being spoken, with one hello wave after walking on
    let gesture: Gesture | null = null;
    if (speaking && s.clip) gesture = SCRIPT[s.clip]?.[s.sentence] ?? null;
    else if (state === "greeting" && s.status === "idle" && !walking.current) {
      const u = t - since.current.at;
      if (u > 3 && u < 5.4) gesture = "wave";
    }
    const a = arm.current;
    a.gesture = gesture;
    // while walking on, the free arm swings against the legs; it goes back to the pocket as he stops
    const swinging = !gesture && e < 0.86;
    const target = gesture ? armTarget(gesture, t, calm ? 0.25 : 1) : swinging ? walkingArm(Math.sin(phase) * stride) : null;
    const lift = 1 - Math.exp(-dt * (calm ? 14 : swinging ? 12 : 6.5));
    let out = false;
    if (rig.canGesture) {
      const { UpperArmR, ForearmR, HandR } = rig.bones;
      UpperArmR.quaternion.slerp(target?.upper ?? rest, lift);
      ForearmR.quaternion.slerp(target?.fore ?? rest, lift);
      HandR.quaternion.slerp(target?.hand ?? rest, lift);
      if (target) a.mesh = target.mesh;
      const raised = ForearmR.quaternion.angleTo(rest) + UpperArmR.quaternion.angleTo(rest);
      out = raised > 0.16;
      armOut.current = out;
      rig.rest.forEach((o) => { o.visible = !out; });
      for (const key of ARM_MESHES) rig.arm[key].visible = out && (key === "ArmGesture" || key === a.mesh);
      HandR.scale.setScalar(Math.min(1, 0.6 + raised * 0.5));
    }

    // lip sync: driven only by the cue timeline of the audio that is actually playing
    const shape = VISEMES[speech.mouthShape()] ?? VISEMES.X;
    const m = mouth.current;
    const fast = 1 - Math.exp(-dt * 24);
    (Object.keys(m) as (keyof typeof m)[]).forEach((key) => { m[key] += (shape[key] - m[key]) * fast; if (m[key] < 0.004) m[key] = 0; });

    const b = blink.current;
    if (t > b.next + 0.16) b.next = t + 1.8 + Math.random() * 3.6;
    b.value = t > b.next ? Math.sin(((t - b.next) / 0.16) * Math.PI) : 0;

    uniforms.uOpen.value = m.jaw;
    uniforms.uWidth.value = 1 + 0.14 * m.wide - 0.42 * m.round;
    uniforms.uTeeth.value = m.teeth;
    uniforms.uBlink.value = Math.max(0, Math.min(1, b.value * 1.25));
    const morphs: Record<string, number> = {
      jawOpen: m.jaw, mouthWide: m.wide, mouthRound: m.round,
      mouthSmile: pose.smile * (1 - 0.6 * Math.min(1, m.jaw + m.round)), browUp: pose.brow,
    };
    for (const mesh of rig.meshes) {
      for (const [key, v] of Object.entries(morphs)) {
        const k = mesh.morphTargetDictionary?.[key];
        if (k === undefined) continue;
        const infl = mesh.morphTargetInfluences!;
        infl[k] = key === "mouthSmile" || key === "browUp" ? infl[k] + (v - infl[k]) * ease : v;
      }
    }
    // read by automated tests and handy for debugging
    const dbg = (window as unknown as { __host?: Record<string, unknown> });
    dbg.__host = { state: effective, gesture: a.gesture, armOut: out, entrance: enter.current, jaw: m.jaw, shape: speech.mouthShape(), head: rig.bones.Head?.rotation.y ?? 0, blink: uniforms.uBlink.value };
  });

  return (
    <group ref={root}>
      <primitive object={gltf.scene} />
    </group>
  );
}
