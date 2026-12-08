"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useCalm } from "@/hooks/useDevice";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import SceneShell from "@/components/layout/SceneShell";
import { RoseCorner } from "@/components/effects/Decorations";
import { wishes, type WishKind } from "@/data/wishes";
import { useSpeech } from "@/hooks/useSpeech";

function WishText({ kind, text }: { kind: WishKind; text: string }) {
  const calm = useCalm();
  const words = text.split(" ");
  if (calm) return <p className={`wish wish-${kind}`}>{text}</p>;
  const from = {
    birthday: { opacity: 0, y: 40, rotate: -6, scale: 0.8 },
    happiness: { opacity: 0, scale: 1.35, filter: "blur(12px)" },
    career: { opacity: 0, x: -36, y: 0 },
    future: { opacity: 0, y: -30, filter: "blur(8px)" },
  }[kind];
  return (
    <p className={`wish wish-${kind}`} aria-label={text}>
      {words.map((w, i) => (
        <motion.span aria-hidden key={i} className="mr-[0.27em] inline-block" initial={from} animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, filter: "blur(0px)" }}
          transition={{ delay: i * 0.11, duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}>{w}</motion.span>
      ))}
    </p>
  );
}

export default function Wishes() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.5 });
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  const s = useSpeech();
  const reading = (s.clip === "wishes" || s.clip === "future") && s.status !== "idle";
  const spoken = reading && s.status === "playing" ? s.sentences[s.sentence] : "";
  // a wish picked by hand stays on screen: the reading carries on, but stops turning the wishes until it ends
  const picked = useRef(0); // when she last chose, 0 = the wishes follow the host
  const was = useRef({ reading: false, restartable: false });

  useEffect(() => {
    const started = reading && !was.current.reading;
    const restarted = s.clip === "wishes" && s.sentence === 0 && was.current.restartable;
    const ended = !reading && was.current.reading;
    // a choice made just before the reading begins still counts
    if (ended || restarted || (started && Date.now() - picked.current > 2000)) picked.current = 0;
    was.current = { reading, restartable: reading && (s.clip !== "wishes" || s.sentence > 0) };
  }, [reading, s.clip, s.sentence]);

  // when the host reads one of these wishes aloud, bring that wish on screen
  useEffect(() => {
    if (!spoken || picked.current) return;
    const k = wishes.findIndex((w) => w.text === spoken);
    if (k >= 0) setI(k);
  }, [spoken]);

  useEffect(() => {
    if (!seen || !auto || spoken) return;
    const t = setTimeout(() => setI((x) => (x + 1) % wishes.length), 3600 + wishes[i].text.length * 30);
    return () => clearTimeout(t);
  }, [i, seen, auto, spoken]);

  const choose = (next: (current: number) => number) => { picked.current = Date.now(); setI(next); };
  const step = (d: number) => choose((x) => (x + d + wishes.length) % wishes.length);
  const toggleAuto = () => { picked.current = auto ? Date.now() : 0; setAuto(!auto); };
  const w = wishes[i];
  return (
    <SceneShell id="wishes" className="stage-scene flex flex-col justify-start lg:justify-center">
      <div className={`wish-light wish-light-${w.kind} pointer-events-none absolute inset-0`} aria-hidden />
      <RoseCorner />
      <div ref={ref} className="relative z-20 text-center lg:w-[62%]">
        <p className="text-xs uppercase tracking-[0.42em] text-gold">Wishes for tomorrow</p>
        <div className="mt-3 flex min-h-[21svh] flex-col items-center justify-center md:min-h-[46vh]" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div key={i} exit={{ opacity: 0, y: -24, filter: "blur(6px)", transition: { duration: 0.45 } }} data-testid="wish">
              <p className="mb-3 text-[0.7rem] uppercase tracking-[0.4em] text-rose-soft">{w.label}</p>
              <WishText kind={w.kind} text={w.text} />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button className="ctl border border-gold/40 bg-ink/60" onClick={() => step(-1)} aria-label="Previous wish"><ChevronLeft /></button>
          <button className="ctl border border-gold/40 bg-ink/60" onClick={toggleAuto} aria-label={auto ? "Pause wishes" : "Auto-play wishes"}>{auto ? <Pause size={18} /> : <Play size={18} />}</button>
          <button className="ctl border border-gold/40 bg-ink/60" onClick={() => step(1)} aria-label="Next wish"><ChevronRight /></button>
        </div>
        <div className="mt-1 flex flex-wrap justify-center">
          {wishes.map((x, k) => (
            // a thin bar to look at, a finger-sized area to tap
            <button key={x.text} className="flex h-8 min-w-7 items-center justify-center px-1" onClick={() => choose(() => k)} aria-label={`Wish ${k + 1}`} aria-current={k === i}>
              <span className={`block h-1.5 rounded-full transition-all ${k === i ? "w-8 bg-gold" : "w-3 bg-white/30"}`} />
            </button>
          ))}
        </div>
      </div>
    </SceneShell>
  );
}
