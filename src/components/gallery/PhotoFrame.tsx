"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { useCalm } from "@/hooks/useDevice";
import type { Photo } from "@/data/photos";
import { useLightbox } from "./GalleryContext";

export type FrameStyle = "keepsake" | "album" | "editorial" | "gilded" | "festive" | "postcard" | "bare";

type Props = {
  list: Photo[]; index: number; frame: FrameStyle; className?: string; delay?: number; rotate?: number;
  from?: "up" | "left" | "right" | "zoom"; caption?: boolean; sizes?: string;
};

/** Shows the whole photograph at its own aspect ratio (never cropped or stretched). */
export default function PhotoFrame({ list, index, frame, className = "", delay = 0, rotate = 0, from = "up", caption = true, sizes = "(max-width:768px) 90vw, 33vw" }: Props) {
  const photo = list[index];
  const open = useLightbox();
  const calm = useCalm();
  const card = useRef<HTMLDivElement>(null);
  const [broken, setBroken] = useState(false);
  if (!photo) return null;
  const hidden = { opacity: 0, y: from === "up" ? 60 : 0, x: from === "left" ? -70 : from === "right" ? 70 : 0, scale: from === "zoom" ? 0.86 : 0.97, rotate: 0 };

  const tilt = (e: React.PointerEvent) => {
    if (calm || e.pointerType !== "mouse" || !card.current) return;
    const r = card.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    card.current.style.transform = `perspective(900px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateZ(12px)`;
  };

  return (
    <motion.figure className={className} initial={hidden} whileInView={{ opacity: 1, y: 0, x: 0, scale: 1, rotate }}
      viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.9, delay, ease: [0.2, 0.7, 0.2, 1] }}>
      <div ref={card} className={`frame frame-${frame}`} onPointerMove={tilt} onPointerLeave={() => card.current && (card.current.style.transform = "")}>
        <button type="button" className="block w-full overflow-hidden" onClick={() => !broken && open(list, index)} aria-label={`Enlarge photo: ${photo.caption}`}>
          {broken ? (
            <span className="flex aspect-[4/5] w-full flex-col items-center justify-center bg-white/5 p-4 text-center text-xs text-cream/60" data-missing>
              Photo not found<br /><code className="mt-1 break-all">{photo.file}</code>
            </span>
          ) : (
            <Image src={photo.src} alt={photo.alt} width={900} height={1125} sizes={sizes} className="photo h-auto w-full" onError={() => setBroken(true)} />
          )}
        </button>
        {caption && <figcaption>{photo.caption}</figcaption>}
      </div>
    </motion.figure>
  );
}
