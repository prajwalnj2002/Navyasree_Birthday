"use client";
import { useEffect, useRef, type CSSProperties, type RefObject } from "react";

type Props = { video: RefObject<HTMLVideoElement | null>; mobile: boolean; calm: boolean };

/** Stable pseudo-random numbers, so decorations keep their places between renders. */
const rand = (i: number, salt: number) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); };

/** Petals and hearts stay in the outer fifth of the screen, alternating left and right. */
const edge = (i: number) => (i % 2 ? 100 - rand(i, 1) * 19 - 2 : rand(i, 1) * 19);

function drift(i: number, salt: number, left: number, size: number, seconds: number): CSSProperties {
  const duration = seconds * (0.75 + rand(i, salt) * 0.6);
  return {
    left: `${left}%`, width: size, height: size, animationDuration: `${duration}s`,
    animationDelay: `${-rand(i, salt + 1) * duration}s`, "--sway": `${(rand(i, salt + 2) - 0.5) * 90}px`,
  } as CSSProperties;
}

/**
 * The surroundings of the cinematic player. The blurred picture is painted from the playing video itself onto a
 * tiny canvas, so there is no second download or decode, it cannot drift out of step and it has no sound.
 */
export default function CinemaBackdrop({ video, mobile, calm }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const v = video.current, c = canvas.current, g = c?.getContext("2d", { alpha: false });
    if (!v || !c || !g) return;
    const gap = calm ? 200 : mobile ? 66 : 40; // milliseconds between repaints
    let last = -Infinity, frame = 0, timer = 0;
    const paint = () => {
      if (v.readyState < 2 || !v.videoWidth) return;
      const h = Math.max(1, Math.round((c.width * v.videoHeight) / v.videoWidth));
      if (c.height !== h) c.height = h;
      g.drawImage(v, 0, 0, c.width, c.height);
      c.dataset.time = v.currentTime.toFixed(3); // read by automated tests
      c.dataset.painted = "true";
    };
    const tick = (now: number) => { if (now - last >= gap) { last = now; paint(); } };
    const perFrame = typeof v.requestVideoFrameCallback === "function";
    // fires only while new frames arrive, so a paused video costs nothing
    const next = (now: number) => { tick(now); frame = v.requestVideoFrameCallback(next); };
    if (perFrame) frame = v.requestVideoFrameCallback(next);
    else timer = window.setInterval(() => { if (!v.paused) paint(); }, gap);
    const events = ["loadeddata", "seeked", "pause", "playing"] as const;
    events.forEach((e) => v.addEventListener(e, paint));
    paint();
    return () => {
      if (perFrame) v.cancelVideoFrameCallback(frame);
      window.clearInterval(timer);
      events.forEach((e) => v.removeEventListener(e, paint));
    };
  }, [video, mobile, calm]);

  const n = calm ? { gold: 0, petals: 0, hearts: 0, bokeh: 4 } : mobile ? { gold: 12, petals: 6, hearts: 4, bokeh: 5 } : { gold: 30, petals: 14, hearts: 9, bokeh: 10 };
  const list = (count: number) => Array.from({ length: count }, (_, i) => i);

  return (
    <div className={`cine-backdrop ${calm ? "cine-calm" : ""}`} aria-hidden data-testid="cine-backdrop">
      <div className="cine-mirror"><canvas ref={canvas} width={96} height={54} /></div>
      <div className="cine-grade" />
      <div className="cine-rays" />
      {list(n.bokeh).map((i) => (
        <span key={`b${i}`} className="cine-bokeh" style={{ ...drift(i, 40, edge(i), 40 + rand(i, 41) * 90, 11), top: `${rand(i, 42) * 90}%` }} />
      ))}
      {list(n.gold).map((i) => <span key={`g${i}`} className="cine-gold" style={drift(i, 10, rand(i, 11) * 100, 2 + rand(i, 12) * 4, 16)} />)}
      {list(n.petals).map((i) => <span key={`p${i}`} className="cine-petal" style={drift(i, 20, edge(i), 9 + rand(i, 21) * 10, 15)} />)}
      {list(n.hearts).map((i) => <span key={`h${i}`} className="cine-love" style={{ ...drift(i, 30, edge(i + 1), 12, 19), fontSize: 9 + rand(i, 31) * 8 }}>♥</span>)}
    </div>
  );
}
