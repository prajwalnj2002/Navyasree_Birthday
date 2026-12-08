"use client";
import { useEffect, useRef, useState } from "react";
import { BACKGROUND_VIDEO } from "@/lib/assets";
import { scenes, type SceneId } from "@/data/scenes";

/**
 * Picture only: this video is permanently muted (the music is a separate element, see lib/audioManager).
 * It is mounted once, so scene changes only cross-fade the overlays above it.
 */
export default function BackgroundVideo({ scene, suspended }: { scene: SceneId; suspended: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const silence = () => { if (!v.muted) v.muted = true; if (v.volume !== 0) v.volume = 0; };
    v.defaultMuted = true;
    silence();
    v.addEventListener("volumechange", silence);
    if (v.error) setFailed(true);
    let timer: number | undefined;
    const play = () => { if (!suspended && !document.hidden) v.play().catch(() => {}); };
    if (suspended) timer = window.setTimeout(() => v.pause(), 1300); // after the fade
    else play();
    const visibility = () => (document.hidden ? v.pause() : play());
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pointerdown", play);
    window.addEventListener("keydown", play);
    return () => {
      window.clearTimeout(timer);
      v.removeEventListener("volumechange", silence);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pointerdown", play);
      window.removeEventListener("keydown", play);
    };
  }, [suspended]);

  return (
    <div className="pointer-events-none fixed inset-0 -z-20 overflow-hidden bg-ink" aria-hidden>
      <div className="fallback-glow absolute inset-0" />
      {!failed && (
        <video ref={ref} id="bg-video" className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000" style={{ opacity: suspended ? 0 : 0.35 }}
          src={BACKGROUND_VIDEO} autoPlay muted loop playsInline preload="auto" disablePictureInPicture onError={() => setFailed(true)} />
      )}
      {scenes.map((s) => (
        <div key={s.id} className="absolute inset-0 transition-opacity duration-1000" style={{ background: s.tint, opacity: s.id === scene ? 0.65 : 0 }} />
      ))}
      <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-transparent to-ink/70" />
    </div>
  );
}
