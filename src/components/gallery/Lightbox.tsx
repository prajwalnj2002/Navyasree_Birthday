"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Photo } from "@/data/photos";

type Props = { view: { list: Photo[]; index: number } | null; onClose: () => void; onStep: (d: number) => void };

export default function Lightbox({ view, onClose, onStep }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const touch = useRef(0);
  const isOpen = !!view;

  useEffect(() => {
    if (!isOpen) return;
    const before = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    box.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onStep(1);
      else if (e.key === "ArrowLeft") onStep(-1);
      else if (e.key === "Tab") {
        const f = Array.from(box.current?.querySelectorAll<HTMLElement>("button") ?? []);
        if (!f.length) return;
        e.preventDefault();
        const i = f.indexOf(document.activeElement as HTMLElement);
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = ""; before?.focus({ preventScroll: true }); };
  }, [isOpen, onClose, onStep]);

  const p = view?.list[view.index];
  return (
    <AnimatePresence>
      {view && p && (
        <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Photo viewer" data-testid="lightbox"
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black/95 outline-none"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 55) onStep(d < 0 ? 1 : -1); }}>
          <motion.div key={p.src} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }}
            className="relative h-[78svh] w-[92vw] md:w-[80vw]">
            <Image src={p.src} alt={p.alt} fill sizes="92vw" quality={85} className="object-contain" />
          </motion.div>
          <p className="mt-3 font-display text-xl italic text-gold-light">{p.caption}</p>
          <p className="text-xs tracking-widest text-cream/50">{view.index + 1} / {view.list.length}</p>
          <button className="ctl absolute right-3 top-3 bg-white/10" onClick={onClose} aria-label="Close photo viewer"><X /></button>
          <button className="ctl absolute bottom-6 left-4 bg-white/10 md:bottom-auto md:top-1/2" onClick={(e) => { e.stopPropagation(); onStep(-1); }} aria-label="Previous photo"><ChevronLeft /></button>
          <button className="ctl absolute bottom-6 right-4 bg-white/10 md:bottom-auto md:top-1/2" onClick={(e) => { e.stopPropagation(); onStep(1); }} aria-label="Next photo"><ChevronRight /></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
