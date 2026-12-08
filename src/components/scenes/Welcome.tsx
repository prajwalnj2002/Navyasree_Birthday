"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Sparkles } from "lucide-react";
import SceneShell from "@/components/layout/SceneShell";
import { Balloons } from "@/components/effects/Decorations";

const words = (text: string, delay: number) =>
  text.split(" ").map((w, i) => (
    <motion.span key={i} className="mr-[0.28em] inline-block" initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: delay + i * 0.07, duration: 0.6 }}>{w}</motion.span>
  ));

/** Visible only at the very top: fades away once the visitor scrolls, and returns when they come back to the start. */
function ScrollHint({ onClick }: { onClick: () => void }) {
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    const update = () => setAtTop(window.scrollY < 80);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    // plain wrapper handles the position, so the animation below can't interfere with it
    <div className="pointer-events-none fixed bottom-[8.75rem] left-1/2 z-30 -translate-x-1/2 lg:bottom-5">
      <AnimatePresence>
        {atTop && (
          <motion.button
            key="scroll-hint"
            type="button"
            onClick={onClick}
            aria-label="Scroll down to continue"
            className="pointer-events-auto flex flex-col items-center gap-1 text-cream/80"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 2.2, duration: 0.8 } }}
            exit={{ opacity: 0, y: 10, transition: { duration: 0.35, delay: 0 } }}
          >
            <span className="whitespace-nowrap text-[0.7rem] uppercase tracking-[0.3em] md:text-xs">Scroll down to continue</span>
            <motion.span
              aria-hidden
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            >
              <ChevronDown size={26} strokeWidth={1.6} />
            </motion.span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Welcome({ onExplore }: { onExplore: () => void }) {
  return (
    <SceneShell id="welcome" className="stage-scene flex flex-col justify-start lg:justify-center">
      <Balloons className="opening-balloons" />
      <div className="relative z-20 text-center lg:w-[56%] lg:pl-[7vw] lg:text-left">
        <p className="mx-auto max-w-xl font-display text-lg italic leading-snug text-cream/75 md:text-2xl lg:mx-0">
          {words("A journey filled with beautiful memories, precious moments, and endless smiles...", 0.15)}
        </p>
        <motion.p className="mt-3 font-display text-2xl font-semibold tracking-wide text-cream md:mt-8 md:text-4xl" data-testid="all-about"
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.9, ease: "easeOut" }}>Today is all about</motion.p>
        <motion.h1 className="font-script leading-[1.2] md:mt-1" initial={{ opacity: 0, scale: 0.92, filter: "blur(10px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }} transition={{ delay: 0.8, duration: 1.1 }}>
          <span className="gold-shimmer inline-block px-2 py-1 text-[clamp(2.55rem,11.5vw,4.4rem)] md:text-7xl lg:text-[clamp(3.2rem,5.3vw,5.6rem)]">Navyasree Hiremath</span>
        </motion.h1>
        <motion.h3 className="font-display text-lg uppercase tracking-[0.28em] text-rose-soft md:mt-2 md:text-2xl"
          initial={{ opacity: 0, y: 16, letterSpacing: "0.5em" }} animate={{ opacity: 1, y: 0, letterSpacing: "0.28em" }} transition={{ delay: 1.1, duration: 0.9 }}>A Celebration of You!</motion.h3>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.7 }}>
          <button className="btn-gold mt-3 !px-5 text-sm uppercase tracking-wider md:mt-9 md:!px-7" onClick={onExplore}>
            <Sparkles size={17} />Continue the Celebration
          </button>
        </motion.div>
      </div>
      <ScrollHint onClick={onExplore} />
    </SceneShell>
  );
}