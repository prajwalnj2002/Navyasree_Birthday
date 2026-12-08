"use client";
import SceneShell, { Heading } from "@/components/layout/SceneShell";
import PhotoFrame from "@/components/gallery/PhotoFrame";
import { getPhotos } from "@/data/photos";

const photos = getPhotos("childhood");
const notes = ["Tiny steps, and a whole world waiting.", "Surrounded by love from the very start.", "The kind of smile families remember forever."];

export default function Childhood() {
  return (
    <SceneShell id="childhood">
      <Heading eyebrow="Chapter one" title="Childhood Memories" text="Little moments that grew into a beautiful story." />
      {/* tall, alternating rows so the memories arrive one after another */}
      <div className="mx-auto max-w-5xl space-y-20 md:space-y-32">
        {photos.map((p, i) => (
          <div key={p.file} className={`flex flex-col items-center gap-6 md:min-h-[62vh] md:gap-14 ${i % 2 ? "md:flex-row-reverse" : "md:flex-row"}`}>
            <PhotoFrame list={photos} index={i} frame="keepsake" rotate={i % 2 ? 2.5 : -2.5} from={i % 2 ? "right" : "left"} className="w-full max-w-sm" sizes="(max-width:768px) 90vw, 384px" />
            <p className="max-w-xs text-center font-script text-3xl leading-relaxed text-gold-light md:text-4xl">{notes[i % notes.length]}</p>
          </div>
        ))}
      </div>
    </SceneShell>
  );
}
