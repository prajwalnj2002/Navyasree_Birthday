"use client";
import { motion } from "framer-motion";
import SceneShell from "@/components/layout/SceneShell";
import { Balloons, Cake, FairyLights, RoseCorner } from "@/components/effects/Decorations";

const letters = (text: string, base: number) => {
  let n = 0;
  return text.split(" ").map((word) => (
    <span key={word} className="mx-[0.18em] inline-block whitespace-nowrap">
      {word.split("").map((c) => {
        const i = n++;
        return <motion.span key={i} className="inline-block" variants={{ hide: { opacity: 0, y: 50, rotateX: -90 }, show: { opacity: 1, y: 0, rotateX: 0, transition: { delay: base + i * 0.035, duration: 0.7 } } }}>{c}</motion.span>;
      })}
    </span>
  ));
};

export default function BirthdayHero() {
  return (
    <SceneShell id="birthday" className="stage-scene flex flex-col justify-start lg:justify-center">
      <div className="aurora pointer-events-none absolute inset-0" aria-hidden />
      <FairyLights />
      <Balloons className="opening-balloons" />
      <RoseCorner />
      <motion.div className="relative z-20 text-center lg:w-[56%] lg:pl-[7vw]" initial="hide" whileInView="show" viewport={{ once: true, amount: 0.4 }}>
        <h2 aria-label="Wishing You the Happiest Birthday, Navyasree Hiremath!" style={{ perspective: 800 }}>
          <span aria-hidden className="block font-display text-[clamp(1.25rem,6vw,1.9rem)] leading-snug tracking-[0.06em] text-cream md:text-5xl lg:text-[clamp(1.9rem,3.1vw,3.4rem)]">{letters("Wishing You the Happiest Birthday,", 0.2)}</span>
          <motion.span aria-hidden className="gold-shimmer mt-2 block font-display text-[clamp(1.7rem,8.6vw,2.3rem)] font-semibold leading-tight md:text-6xl lg:text-[clamp(2.4rem,4.2vw,4.5rem)]"
            variants={{ hide: { opacity: 0, scale: 0.8, filter: "blur(14px)" }, show: { opacity: 1, scale: 1, filter: "blur(0px)", transition: { delay: 1.2, duration: 1.4 } } }}>
            Navyasree<br />Hiremath!
          </motion.span>
        </h2>
        <motion.div variants={{ hide: { opacity: 0, y: 30 }, show: { opacity: 1, y: 0, transition: { delay: 2, duration: 1 } } }}>
          <Cake className="mx-auto mt-3 h-[13svh] md:mt-4 lg:h-[22svh]" />
          <p className="mt-2 font-script text-2xl text-rose-soft md:text-3xl">A day made for you</p>
        </motion.div>
      </motion.div>
    </SceneShell>
  );
}
