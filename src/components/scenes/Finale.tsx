"use client";
import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ChevronDown, RotateCcw } from "lucide-react";
import SceneShell from "@/components/layout/SceneShell";
import { Balloons, Cake, FairyLights, RoseCorner } from "@/components/effects/Decorations";
import { useLightbox } from "@/components/gallery/GalleryContext";
import { FINALE_PHOTO_FILE, getPhotos } from "@/data/photos";
import { goTo } from "@/components/layout/Navigation";

const photo = getPhotos("celebrations").find((p) => p.file === FINALE_PHOTO_FILE)!;

export default function Finale({ onReplay }: { onReplay: () => void }) {
  const open = useLightbox();
  const [broken, setBroken] = useState(false);
  return (
    <SceneShell id="finale" className="stage-scene flex flex-col justify-start lg:justify-center">
      <div className="spotlights pointer-events-none absolute inset-0" aria-hidden />
      <FairyLights />
      <Balloons className="absolute -left-1 top-16 h-32 opacity-70 md:h-64" />
      <RoseCorner />
      <div className="relative z-20 text-center lg:w-[62%]">
        <motion.h2 className="gold-shimmer font-display text-[1.65rem] font-semibold leading-tight md:text-5xl" initial={{ opacity: 0, scale: 0.7 }}
          whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 1.6, type: "spring", bounce: 0.3 }}>HAPPY BIRTHDAY NAVYASREE</motion.h2>
        <motion.p className="mt-2 font-script text-xl text-cream md:text-3xl" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.9, duration: 1 }}>
          May your future be brighter than your dreams.</motion.p>
        <div className="mt-3 flex items-end justify-center gap-2 md:mt-5">
          <Cake className="hidden h-[16svh] sm:block" />
          <motion.button className="frame frame-gilded inline-block" onClick={() => !broken && open([photo], 0)} aria-label="Enlarge the final photo"
            initial={{ opacity: 0, rotateY: 90, scale: 0.8 }} whileInView={{ opacity: 1, rotateY: 0, scale: 1 }} viewport={{ once: true }} transition={{ delay: 1.7, duration: 1.4 }}>
            {broken ? <span className="flex h-[17svh] w-40 items-center justify-center p-2 text-xs" data-missing>Photo not found: {photo.file}</span>
              : <Image src={photo.src} alt={photo.alt} width={900} height={1125} sizes="(max-width:768px) 70vw, 420px" className="h-[17svh] w-auto max-w-[70vw] object-contain lg:h-[32svh]" onError={() => setBroken(true)} />}
          </motion.button>
          <Cake className="hidden h-[16svh] -scale-x-100 xl:block" />
        </div>
        <div className="mt-3 flex justify-center gap-2 md:mt-4">
          <button className="btn-outline !px-3 !text-xs md:!px-5 md:!text-sm" onClick={onReplay}><RotateCcw size={15} />Replay celebration</button>
          <button className="btn-gold !min-h-[2.75rem] !px-3 !py-2 text-xs md:!px-5 md:text-base" onClick={() => goTo("surprise")}>One more surprise<ChevronDown size={16} /></button>
        </div>
      </div>
    </SceneShell>
  );
}
