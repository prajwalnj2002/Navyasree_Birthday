"use client";
import { useRef } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Compass } from "lucide-react";
import SceneShell, { Heading } from "@/components/layout/SceneShell";
import PhotoFrame from "@/components/gallery/PhotoFrame";
import { getPhotos } from "@/data/photos";

const photos = getPhotos("travel");

export default function Travel() {
  const rail = useRef<HTMLDivElement>(null);
  const move = (d: number) => rail.current?.scrollBy({ left: d * Math.min(rail.current.clientWidth * 0.8, 700), behavior: "smooth" });
  return (
    <SceneShell id="travel" className="!px-0">
      <svg viewBox="0 0 1200 700" className="pointer-events-none absolute inset-0 h-full w-full opacity-40" preserveAspectRatio="xMidYMid slice" aria-hidden>
        {[90, 170, 250].map((r) => <circle key={r} cx="1020" cy="150" r={r} fill="none" stroke="#7fd8cf" strokeOpacity=".18" />)}
        {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${i * 120} 0Q${i * 120 + 70} 350 ${i * 120} 700`} fill="none" stroke="#7fd8cf" strokeOpacity=".1" />)}
        <motion.path d="M-20 560C180 420 260 650 470 520S760 300 900 420 1100 330 1230 200" fill="none" stroke="#e8c37a" strokeWidth="2.5" strokeDasharray="3 11" strokeLinecap="round"
          initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 3.5, ease: "easeInOut" }} />
      </svg>
      <div className="px-5"><Heading eyebrow="Wander & wonder" title="Travel & Adventures" text="Swipe or use the arrows to follow the journey." /></div>
      <div ref={rail} className="rail relative flex snap-x snap-mandatory items-center gap-8 overflow-x-auto px-[8vw] py-8" tabIndex={0} aria-label="Travel photographs">
        {photos.map((p, i) => (
          <div key={p.file} className={`w-[74vw] shrink-0 snap-center sm:w-[340px] ${i % 2 ? "md:translate-y-8" : "md:-translate-y-4"}`}>
            <p className="mb-2 flex items-center gap-2 text-xs tracking-[0.35em] text-teal-200/80"><Compass size={14} />STOP {String(i + 1).padStart(2, "0")}</p>
            <PhotoFrame list={photos} index={i} frame="postcard" rotate={i % 2 ? 1.5 : -1.5} from="right" sizes="(max-width:640px) 74vw, 340px" />
          </div>
        ))}
      </div>
      <div className="mt-8 flex justify-center gap-4">
        <button className="ctl border border-gold/40 bg-ink/60" onClick={() => move(-1)} aria-label="Scroll travel photos left"><ChevronLeft /></button>
        <button className="ctl border border-gold/40 bg-ink/60" onClick={() => move(1)} aria-label="Scroll travel photos right"><ChevronRight /></button>
      </div>
    </SceneShell>
  );
}
