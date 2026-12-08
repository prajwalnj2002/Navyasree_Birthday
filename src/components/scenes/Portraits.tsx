"use client";
import { useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import SceneShell, { Heading } from "@/components/layout/SceneShell";
import PhotoFrame, { type FrameStyle } from "@/components/gallery/PhotoFrame";
import { getPhotos, type Photo } from "@/data/photos";
import { useCalm, useIsMobile } from "@/hooks/useDevice";

const portraits = getPhotos("portraits");
const more = getPhotos("reference");
const frames: FrameStyle[] = ["gilded", "editorial", "bare", "gilded"];

function Column({ items, list, y, offset }: { items: number[]; list: Photo[]; y: MotionValue<number> | number; offset: string }) {
  return (
    <motion.div style={{ y }} className={`space-y-5 md:space-y-10 ${offset}`}>
      {items.map((i, n) => <PhotoFrame key={list[i].file} list={list} index={i} frame={frames[i % frames.length]} delay={(n % 3) * 0.1} from="zoom" />)}
    </motion.div>
  );
}

function Wall({ list, start, columns }: { list: Photo[]; start: number; columns: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  const mobile = useIsMobile();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const slow = useTransform(scrollYProgress, [0, 1], [40, -40]);
  const fast = useTransform(scrollYProgress, [0, 1], [95, -95]);
  const flat = calm || mobile;
  const n = mobile ? 2 : columns;
  const cols = Array.from({ length: n }, (_, c) => list.map((_, i) => i).filter((i) => i >= start && (i - start) % n === c));
  return (
    <div ref={ref} className={`mx-auto grid max-w-6xl items-start gap-4 md:gap-10 ${n === 2 ? "grid-cols-2" : n === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
      {cols.map((c, k) => <Column key={k} items={c} list={list} y={flat ? 0 : k % 2 ? fast : slow} offset={k % 2 ? "mt-10 md:mt-24" : ""} />)}
    </div>
  );
}

export default function Portraits() {
  return (
    <SceneShell id="portraits">
      <Heading eyebrow="The exhibition" title="Beautiful Portraits" text="Select any photograph to view it full screen." />
      <div className="mx-auto mb-20 grid max-w-6xl items-center gap-8 md:grid-cols-[1.25fr_1fr]">
        <PhotoFrame list={portraits} index={0} frame="gilded" from="left" sizes="(max-width:768px) 92vw, 620px" />
        <div className="mx-auto w-4/5 md:w-full">
          <p className="mb-6 font-display text-3xl italic leading-snug text-cream md:text-4xl">Every frame holds a different shade of her.</p>
          <div className="float-slow"><PhotoFrame list={portraits} index={1} frame="editorial" from="right" sizes="(max-width:768px) 75vw, 440px" /></div>
        </div>
      </div>
      <Wall list={portraits} start={2} columns={3} />
      <h3 className="mb-12 mt-32 text-center font-script text-4xl text-rose-soft md:text-5xl">More lovely moments</h3>
      <Wall list={more} start={0} columns={4} />
    </SceneShell>
  );
}
