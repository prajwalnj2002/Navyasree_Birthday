"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useCalm, useIsMobile, useMedia, useWebGL } from "@/hooks/useDevice";
import { useSpeech } from "@/hooks/useSpeech";
import { sceneById, type SceneId } from "@/data/scenes";
import type { ClipId } from "@/data/speech";
import type { HostState } from "./controller";

/** Body language that goes with each recorded message. */
const CLIP_STATE: Partial<Record<ClipId, HostState>> = {
  welcome: "greeting", birthday: "talking", growing: "talking", wishes: "talking", future: "presenting", closing: "celebrating", ending: "talking",
};

const HostCanvas = dynamic(() => import("./HostCanvas"), { ssr: false });

/** One persistent canvas that glides between positions, so the model is loaded only once. */
export default function HostStage({ scene, hidden, ending = false, onReady: announce }: { scene: SceneId; hidden: boolean; ending?: boolean; onReady: () => void }) {
  const cfg = sceneById[scene];
  const s = useSpeech();
  const mobile = useIsMobile();
  const calm = useCalm();
  const webgl = useWebGL();
  const wide = useMedia("(min-width: 1440px)");
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState(true);
  const look = useRef({ x: 0, y: 0 });
  // he walks on at the start, and again for the finale and the final surprise
  const [entrance, setEntrance] = useState(0);
  useEffect(() => { if (scene === "finale" || scene === "surprise") setEntrance((n) => n + 1); }, [scene]);
  useEffect(() => { if (ending) setEntrance((n) => n + 1); }, [ending]); // he walks on again for the closing screen
  const speaking = s.status === "playing" || s.status === "paused";
  // on the closing screen he stays in view: full length on a wide screen, a small portrait on a narrower one
  const place = ending ? (wide ? "ending" : "corner") : cfg.host;
  const corner = place === "corner";
  const visible = !hidden && (!corner || speaking || ending);
  // one steady view per position, so he never swells towards the camera or loses a hand when he starts talking
  const framing = corner ? "corner" : place === "centre" ? "centre" : "full";
  // closing screen: placed here, not in the stylesheet, so it always sits above the cinema overlay
  const endingStyle: CSSProperties | undefined = !ending ? undefined
    : wide ? { zIndex: 80, left: "auto", right: "2vw", width: "22vw", bottom: 0, height: "80svh" }
    : { zIndex: 80, bottom: ".75rem" };

  useEffect(() => {
    const move = (e: PointerEvent) => { look.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 }; };
    const vis = () => setTab(!document.hidden);
    // a lifted finger leaves no pointer to follow, so his head returns to centre (a mouse keeps tracking)
    const release = (e: PointerEvent) => { if (e.pointerType !== "mouse") look.current = { x: 0, y: 0 }; };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("pointercancel", release, { passive: true });
    document.addEventListener("visibilitychange", vis);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", release); window.removeEventListener("pointercancel", release); document.removeEventListener("visibilitychange", vis); };
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const onError = useCallback(() => setFailed(true), []);
  const unavailable = webgl === false || failed;
  useEffect(() => { if (ready || unavailable) announce(); }, [ready, unavailable, announce]);

  return (
    <div className={`host-stage pos-${place}`} style={endingStyle} data-visible={visible} data-scene={scene} data-ending={ending} data-ready={ready} data-framing={framing} data-testid="host" aria-label="3D birthday host" role="img">
      {unavailable ? (
        <div className="flex h-full items-end justify-center pb-6">
          <div className="rounded-2xl border border-gold/40 bg-ink/70 px-5 py-4 text-center text-sm text-cream/80">
            <p className="font-display text-xl text-gold-light">Your birthday host</p>
            <p>3D view isn’t available on this device.<br />His voice and subtitles still work.</p>
          </div>
        </div>
      ) : webgl ? (
        <>
          {!ready && <p className="absolute inset-x-0 bottom-1/3 animate-pulse text-center text-xs tracking-[0.3em] text-gold/80">YOUR HOST IS ARRIVING</p>}
          <HostCanvas state={speaking ? (s.clip && CLIP_STATE[s.clip]) || cfg.active : s.finished.includes("closing") && scene === "finale" ? "ending" : cfg.idle} framing={framing} calm={calm} mobile={mobile}
            running={visible && tab} look={look} entrance={entrance} onReady={onReady} onError={onError} />
        </>
      ) : null}
    </div>
  );
}
