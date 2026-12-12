"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { chapters, type SceneId } from "@/data/scenes";
import { Baby, Cake, Clapperboard, Compass, Frame, LogOut, PartyPopper, Sparkles, Sprout, Star, type LucideIcon } from "lucide-react";
import SoundControl from "./SoundControl";

export const goTo = (id: SceneId) => {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = document.getElementById(id);
  if (!el) return;
  const scroll = () => el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  scroll();
  // photographs loading on the way can shift the page, so settle on the target unless the visitor takes over
  const timers = [1100, 2100, 3100].map((ms) => window.setTimeout(() => { if (Math.abs(el.getBoundingClientRect().top) > 4) scroll(); }, ms));
  const cancel = () => timers.forEach(window.clearTimeout);
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((e) => window.addEventListener(e, cancel, { once: true, passive: true }));
};

/** Ends the session on the server, then returns to the sign-in page. */
const signOut = () => { fetch("/api/logout", { method: "POST", credentials: "same-origin" }).finally(() => window.location.replace("/login")); };

const ICONS: LucideIcon[] = [Sparkles, Baby, Sprout, Frame, PartyPopper, Compass, Star, Cake, Clapperboard];

export default function Navigation({ active, hidden }: { active: SceneId; hidden: boolean }) {
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 110, damping: 26 });
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  if (hidden) return null;
  const index = Math.max(0, chapters.findIndex((c) => c.scenes.includes(active)));
  const Current = ICONS[index];
  const choose = (id: SceneId) => { setOpen(false); goTo(id); };
  return (
    <>
      <motion.div className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-gradient-to-r from-rose-deep via-gold to-gold-light" style={{ scaleX: bar }} data-testid="progress" />
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-between gap-3 bg-gradient-to-b from-ink/90 via-ink/50 to-transparent px-4 pb-6 pt-3 md:px-8">
        <button className="pointer-events-auto min-w-0 text-left leading-none" onClick={() => choose("welcome")} aria-label="Navyasree, her story: go to the beginning">
          <span className="block font-script text-2xl leading-7 text-gold-light">Navyasree</span>
          <span className="hidden pl-0.5 font-display text-[0.62rem] uppercase tracking-[0.42em] text-cream/60 lg:block">Her story</span>
          {/* on phones the current chapter sits under the name, clear of the content */}
          <span className="block max-w-[11rem] truncate pl-0.5 font-display text-[0.62rem] uppercase tracking-[0.08em] text-gold lg:hidden">{chapters[index].title}</span>
        </button>

        {/* wide screens: a golden thread through the nine chapters */}
        <nav className="story-thread pointer-events-auto hidden lg:flex" aria-label="Story chapters">
          {chapters.map((c, i) => {
            const Icon = ICONS[i], on = i === index;
            return (
              <button key={c.title} className="bead" aria-label={c.title} aria-current={on ? "step" : undefined} data-seen={i < index} onClick={() => choose(c.scenes[0])}>
                {on && <motion.span layoutId="chapter-medal" className="medal" transition={{ type: "spring", bounce: 0.25, duration: 0.8 }} />}
                <span className="gem" aria-hidden />
                <Icon size={15} className="bead-icon" aria-hidden />
                <span className="bead-label" aria-hidden>{c.title}</span>
              </button>
            );
          })}
        </nav>

        <div className="pointer-events-auto flex items-center gap-2">
          <SoundControl />
          <button className="chapter-pill" onClick={() => setOpen((o) => !o)} aria-label="Chapters" aria-expanded={open} data-testid="chapter-button">
            <Current size={15} className="text-gold lg:hidden" aria-hidden />
            <span className="whitespace-nowrap text-left font-display text-sm uppercase tracking-[0.2em] tabular-nums">{String(index + 1).padStart(2, "0")}<span className="text-cream/45 max-[399px]:hidden"> / 09</span></span>
            <span className={`burger ${open ? "burger-open" : ""}`} aria-hidden><i /><i /></span>
          </button>
        </div>
      </header>
      <AnimatePresence mode="wait">
        {!open && (
          <motion.p key={index} className="chapter-caption" initial={{ opacity: 0, y: -6, letterSpacing: "0.5em" }} animate={{ opacity: 1, y: 0, letterSpacing: "0.3em" }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.45 }} data-testid="chapter-name">
            {chapters[index].title}
          </motion.p>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <>
            <motion.div key="veil" className="fixed inset-0 z-[44] bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.nav key="panel" initial={{ opacity: 0, y: -16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -12 }} aria-label="Chapters" className="chapter-panel">
              <p className="chapter-heading">Navyasree <span aria-hidden>—</span> Her Story</p>
              <ol>
                {chapters.map((c, i) => {
                  const Icon = ICONS[i];
                  return (
                    <motion.li key={c.title} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.035 * i + 0.05 }}>
                      <button className="chapter-link" aria-current={i === index ? "true" : undefined} onClick={() => choose(c.scenes[0])}>
                        <span className="chapter-icon" aria-hidden><Icon size={15} /></span>
                        <span className="flex-1">{c.title}</span>
                        <span className="text-xs tabular-nums text-gold/60" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
                      </button>
                    </motion.li>
                  );
                })}
              </ol>
              <button className="chapter-link mt-2" onClick={signOut}>
                <span className="chapter-icon" aria-hidden><LogOut size={15} /></span>
                <span className="flex-1">Sign out</span>
              </button>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
