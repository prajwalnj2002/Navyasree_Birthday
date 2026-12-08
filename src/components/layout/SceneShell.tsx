"use client";
import { forwardRef, type ReactNode } from "react";
import { motion } from "framer-motion";
import type { SceneId } from "@/data/scenes";

const SceneShell = forwardRef<HTMLElement, { id: SceneId; children: ReactNode; className?: string }>(function SceneShell({ id, children, className = "" }, ref) {
  return <section ref={ref} id={id} data-scene={id} className={`relative min-h-[100svh] w-full overflow-hidden px-5 py-24 md:px-12 lg:px-20 ${className}`}>{children}</section>;
});
export default SceneShell;

export function Heading({ eyebrow, title, text, align = "center" }: { eyebrow: string; title: string; text?: string; align?: "center" | "left" }) {
  return (
    <motion.header className={`relative mb-14 ${align === "center" ? "mx-auto text-center" : "text-left"} max-w-2xl`}
      initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 1 }}>
      <p className="text-xs uppercase tracking-[0.42em] text-gold">{eyebrow}</p>
      <h2 className="mt-3 font-display text-5xl leading-[1.05] text-cream md:text-7xl">{title}</h2>
      <span className={`mt-5 block h-px w-28 bg-gradient-to-r from-transparent via-gold to-transparent ${align === "center" ? "mx-auto" : ""}`} />
      {text && <p className="mt-4 text-cream/70">{text}</p>}
    </motion.header>
  );
}
