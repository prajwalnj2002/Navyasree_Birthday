"use client";
import { useRef } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import SceneShell, { Heading } from "@/components/layout/SceneShell";
import PhotoFrame, { type FrameStyle } from "@/components/gallery/PhotoFrame";
import { getPhotos, type Photo } from "@/data/photos";
import manifest from "@/data/manifest.json";

const photos = getPhotos("school"); // files stay in public/images/school
const layout: { width: string; frame: FrameStyle; rotate: number }[] = [
  { width: "md:w-[78%]", frame: "album", rotate: -1.5 },
  { width: "md:w-[92%]", frame: "editorial", rotate: 0 },
  { width: "md:w-[68%]", frame: "postcard", rotate: 2 },
];

/** Photos are grouped as listed in manifest.json; anything not listed joins the last group. */
const groups = manifest.growingGroups.map((g) => ({ ...g, photos: g.files.map((f) => photos.find((p) => p.file === f)).filter(Boolean) as Photo[] }));
const listed = new Set(manifest.growingGroups.flatMap((g) => g.files));
groups[groups.length - 1].photos.push(...photos.filter((p) => !listed.has(p.file)));
const ordered = groups.flatMap((g) => g.photos); // the lightbox pages through the years in this order

export default function GrowingYears() {
  const track = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: track, offset: ["start 70%", "end 60%"] });
  const line = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  return (
    <SceneShell id="growing">
      <Heading eyebrow="Chapter two" title="Growing Years" text="Every lesson, every friendship, every step forward." />
      <div ref={track} className="relative mx-auto max-w-5xl">
        <span className="absolute left-2 top-0 h-full w-px bg-white/10 md:left-1/2" aria-hidden />
        <motion.span className="absolute left-2 top-0 h-full w-px origin-top bg-gradient-to-b from-gold-light via-gold to-rose-deep md:left-1/2" style={{ scaleY: line }} aria-hidden />
        {groups.filter((g) => g.photos.length).map((g) => (
          <div key={g.title} className="mb-20 last:mb-0">
            <motion.div className="relative z-10 mb-10 ml-8 w-max max-w-[88%] rounded-2xl border border-gold/35 bg-ink/90 px-6 py-4 text-left md:mx-auto md:text-center"
              initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.7 }} transition={{ duration: 0.8 }}>
              <h3 className="gold-text font-display text-3xl md:text-4xl">{g.title}</h3>
              <p className="mt-1 text-sm text-cream/65">{g.text}</p>
            </motion.div>
            <ol className="space-y-14 md:space-y-6">
              {g.photos.map((p) => {
                const i = ordered.indexOf(p);
                const l = layout[i % layout.length];
                const right = i % 2 === 1;
                return (
                  <li key={p.file} className={`relative pl-8 md:flex md:w-1/2 md:pl-0 ${right ? "md:ml-auto md:justify-start md:pl-12" : "md:justify-end md:pr-12"}`}>
                    <motion.span className={`absolute left-2 top-10 h-3 w-3 -translate-x-1/2 rounded-full bg-gold shadow-[0_0_18px_#e8c37a] ${right ? "md:left-0" : "md:left-full"}`}
                      initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} />
                    <div className={`w-full ${l.width}`}>
                      <PhotoFrame list={ordered} index={i} frame={l.frame} rotate={l.rotate} from={right ? "right" : "left"} sizes="(max-width:768px) 85vw, 440px" />
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
    </SceneShell>
  );
}
