"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { Photo } from "@/data/photos";
import Lightbox from "./Lightbox";

const Ctx = createContext<(list: Photo[], index: number) => void>(() => {});
export const useLightbox = () => useContext(Ctx);

export function GalleryProvider({ children, onToggle }: { children: ReactNode; onToggle?: (open: boolean) => void }) {
  const [view, setView] = useState<{ list: Photo[]; index: number } | null>(null);
  const open = useCallback((list: Photo[], index: number) => { setView({ list, index }); onToggle?.(true); }, [onToggle]);
  const close = useCallback(() => { setView(null); onToggle?.(false); }, [onToggle]);
  const go = useCallback((d: number) => setView((v) => v && { ...v, index: (v.index + d + v.list.length) % v.list.length }), []);
  return (
    <Ctx.Provider value={open}>
      {children}
      <Lightbox view={view} onClose={close} onStep={go} />
    </Ctx.Provider>
  );
}
