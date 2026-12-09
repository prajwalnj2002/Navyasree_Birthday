import manifest from "./manifest.json";
import { photoUrl } from "@/lib/assets";

export type Category = keyof typeof manifest.photos;

export type Photo = {
  src: string;
  file: string;
  caption: string;
  alt: string;
};

export function getPhotos(category: Category): Photo[] {
  return (manifest.photos[category] as string[][]).map(
    ([file, caption]) => ({
      file,
      caption,
      src: photoUrl(category, file),
      alt: `Navyasree — ${caption}`,
    })
  );
}

/** Held back from the celebrations gallery and revealed in the grand finale. */
export const FINALE_PHOTO_FILE = "Navya last.png";
