"use client";
import { useEffect, useRef } from "react";
import type { Effect } from "@/data/scenes";

type P = { kind: Effect | "spark"; x: number; y: number; vx: number; vy: number; s: number; a: number; r: number; vr: number; ph: number; life: number; color: string };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const CONFETTI = ["#e8c37a", "#c41e3a", "#fff6ea", "#f3b6bd", "#d89b3c"];

function sprite(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void) {
  const el = document.createElement("canvas");
  el.width = el.height = size;
  draw(el.getContext("2d")!, size);
  return el;
}
const makeSprites = () => ({
  hearts: sprite(96, (c, s) => {
    const g = c.createLinearGradient(0, 20, 0, 78); g.addColorStop(0, "#ff5a6e"); g.addColorStop(1, "#8f0b25");
    c.shadowColor = "rgba(255,40,70,.9)"; c.shadowBlur = 16; c.fillStyle = g; c.translate(s / 2, s / 2);
    c.beginPath(); c.moveTo(0, 24); c.bezierCurveTo(-34, 2, -27, -24, -13, -24); c.bezierCurveTo(-5, -24, -1, -18, 0, -13);
    c.bezierCurveTo(1, -18, 5, -24, 13, -24); c.bezierCurveTo(27, -24, 34, 2, 0, 24); c.fill();
  }),
  petals: sprite(96, (c, s) => {
    c.translate(s / 2, s / 2);
    const g = c.createRadialGradient(0, 22, 4, 0, -4, 46); g.addColorStop(0, "#4d0412"); g.addColorStop(0.55, "#a90f2d"); g.addColorStop(1, "#e04257");
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 36); c.bezierCurveTo(-40, 18, -38, -30, -12, -34); c.quadraticCurveTo(-3, -35, 0, -26);
    c.quadraticCurveTo(6, -37, 17, -32); c.bezierCurveTo(40, -20, 33, 22, 0, 36); c.fill();
    c.strokeStyle = "rgba(255,170,180,.28)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 32); c.quadraticCurveTo(-8, 4, -2, -22); c.stroke();
  }),
  glow: (color: string) => sprite(64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, color); g.addColorStop(0.25, color.replace(",1)", ",.55)")); g.addColorStop(1, color.replace(",1)", ",0)"));
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  }),
});

/** All particles for the page on one canvas: no DOM nodes per particle. */
export default function Atmosphere({ effects, density = 1, calm, paused, className }: { effects: Partial<Record<Effect, number>>; density?: number; calm: boolean; paused?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const fx = useRef(effects);
  fx.current = effects;
  const key = JSON.stringify(effects);
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const sp = makeSprites();
    const glows = { gold: sp.glow("rgba(255,214,140,1)"), warm: sp.glow("rgba(255,178,110,1)"), bokeh: sp.glow("rgba(255,205,220,1)"), stars: sp.glow("rgba(255,248,230,1)") };
    let list: P[] = [];
    let w = 0, h = 0, raf = 0, last = performance.now(), nextBurst = 0.6, clock = 0;

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const spawn = (kind: Effect, anywhere: boolean): P => {
      const p: P = { kind, x: rnd(0, w), y: rnd(0, h), vx: 0, vy: 0, s: 8, a: 1, r: rnd(0, 6.28), vr: 0, ph: rnd(0, 6.28), life: 1, color: "" };
      const depth = Math.random();
      if (kind === "hearts") Object.assign(p, { s: 12 + depth * 24, vy: -(14 + depth * 26), vx: Math.random() < 0.35 ? rnd(12, 30) : rnd(-5, 5), a: 0.25 + depth * 0.55, r: rnd(-0.3, 0.3), y: anywhere ? p.y : h + 40 });
      else if (kind === "petals") Object.assign(p, { s: 10 + depth * depth * 30, vy: 22 + depth * 42, vx: rnd(-10, 14), a: 0.4 + depth * 0.5, vr: rnd(-1.1, 1.1), y: anywhere ? p.y : -40 });
      else if (kind === "confetti") Object.assign(p, { s: rnd(5, 10), vy: rnd(35, 85), vx: rnd(-18, 18), a: 0.8, vr: rnd(-4, 4), y: anywhere ? p.y : -20, color: CONFETTI[(Math.random() * CONFETTI.length) | 0] });
      else if (kind === "bokeh") Object.assign(p, { s: rnd(30, 110), vy: rnd(-8, -2), vx: rnd(-4, 4), a: rnd(0.05, 0.17), y: anywhere ? p.y : h + 80 });
      else if (kind === "stars") Object.assign(p, { s: rnd(4, 13), a: rnd(0.35, 0.9) });
      else Object.assign(p, { s: rnd(5, 17), vy: rnd(-22, -5), vx: rnd(-6, 6), a: rnd(0.3, 0.85), y: anywhere ? p.y : h + 20 });
      return p;
    };
    const populate = () => {
      const sparks = list.filter((p) => p.kind === "spark");
      const next: P[] = [];
      (Object.entries(fx.current) as [Effect, number][]).forEach(([kind, n]) => {
        if (kind === "fireworks") return;
        const target = Math.round(n * density * (calm ? 0.4 : 1));
        const have = list.filter((p) => p.kind === kind).slice(0, target);
        while (have.length < target) have.push(spawn(kind, true));
        next.push(...have);
      });
      list = next.concat(sparks);
    };
    const burst = () => {
      const x = rnd(w * 0.1, w * 0.9), y = rnd(h * 0.08, h * 0.45);
      const color = [glows.gold, glows.warm, glows.bokeh][(Math.random() * 3) | 0];
      const n = Math.round(54 * Math.max(0.5, density));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283, v = rnd(60, 190);
        list.push({ kind: "spark", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rnd(7, 13), a: 1, r: 0, vr: 0, ph: color === glows.gold ? 0 : color === glows.warm ? 1 : 2, life: 1, color: "" });
      }
    };
    const draw = (dt: number) => {
      clock += dt;
      ctx.clearRect(0, 0, w, h);
      if (fx.current.fireworks && !calm && clock > nextBurst) { burst(); nextBurst = clock + rnd(0.8, 2.1); }
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.ph += p.kind === "spark" ? 0 : dt;
        if (p.kind === "spark") { p.vx *= 1 - dt * 1.6; p.vy = p.vy * (1 - dt * 1.6) + 55 * dt; p.life -= dt * 0.7; if (p.life <= 0) { list.splice(i, 1); continue; } }
        p.x += (p.vx + (p.kind === "petals" || p.kind === "hearts" ? Math.sin(p.ph * 1.3) * 16 : 0)) * dt;
        p.y += p.vy * dt;
        p.r += p.vr * dt;
        if (p.kind !== "spark" && (p.y < -130 || p.y > h + 130 || p.x < -130 || p.x > w + 130)) {
          if (fx.current[p.kind]) { list[i] = spawn(p.kind as Effect, false); if (p.x > w) list[i].x = -20; } else list.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        if (p.kind === "hearts" || p.kind === "petals") {
          ctx.globalAlpha = p.a;
          if (p.kind === "petals") ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(p.ph * 1.7)), 1);
          ctx.drawImage(sp[p.kind], -p.s, -p.s, p.s * 2, p.s * 2);
        } else if (p.kind === "confetti") {
          ctx.globalAlpha = p.a; ctx.fillStyle = p.color; ctx.scale(1, Math.cos(p.ph * 5)); ctx.fillRect(-p.s / 2, -p.s * 0.8, p.s, p.s * 1.6);
        } else {
          ctx.globalCompositeOperation = "lighter";
          const twinkle = p.kind === "stars" ? 0.45 + 0.55 * Math.abs(Math.sin(p.ph * 1.4)) : p.kind === "spark" ? p.life : 0.7 + 0.3 * Math.sin(p.ph * 2);
          ctx.globalAlpha = p.a * twinkle;
          const img = p.kind === "spark" ? [glows.gold, glows.warm, glows.bokeh][p.ph] : glows[p.kind as keyof typeof glows];
          ctx.drawImage(img, -p.s, -p.s, p.s * 2, p.s * 2);
        }
        ctx.restore();
      }
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      draw(dt);
      raf = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      populate();
      if (calm || paused) draw(0); // reduced motion: a still, sparse composition
      else if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); }
    };
    redraw.current = run;
    const resize = () => { size(); run(); };
    const vis = () => (document.hidden ? cancelAnimationFrame(raf) : run());
    size(); run();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", vis); };
  }, [calm, density, paused]);

  useEffect(() => redraw.current(), [key]);
  return <canvas ref={ref} className={`pointer-events-none h-full w-full ${className ?? ""}`} aria-hidden />;
}
