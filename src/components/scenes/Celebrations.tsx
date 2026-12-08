"use client";
import SceneShell, { Heading } from "@/components/layout/SceneShell";
import PhotoFrame from "@/components/gallery/PhotoFrame";
import { Balloons, FairyLights, RoseCorner } from "@/components/effects/Decorations";
import { FINALE_PHOTO_FILE, getPhotos } from "@/data/photos";

const photos = getPhotos("celebrations").filter((p) => p.file !== FINALE_PHOTO_FILE);
const place = ["md:-rotate-0", "md:mt-20", "md:-mt-6", "md:mt-14"];

export default function Celebrations() {
  return (
    <SceneShell id="celebrations">
      <FairyLights />
      <Balloons className="absolute right-0 top-24 h-36 opacity-70 md:h-64" />
      <RoseCorner /><RoseCorner flip />
      <Heading eyebrow="Joyful days" title="Celebrations & Special Moments" />
      <div className="mx-auto grid max-w-5xl gap-12 pb-20 sm:grid-cols-2">
        {photos.map((p, i) => (
          <PhotoFrame key={p.file} list={photos} index={i} frame="festive" rotate={i % 2 ? 2 : -2} delay={(i % 2) * 0.18} from="zoom"
            className={`mx-auto w-full max-w-md ${place[i % place.length]}`} sizes="(max-width:640px) 90vw, 448px" />
        ))}
      </div>
    </SceneShell>
  );
}
