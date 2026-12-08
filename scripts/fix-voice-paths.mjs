import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(file);
    else if (entry.isFile() && file.endsWith(".json")) {
      const oldText = await readFile(file, "utf8");
      const newText = oldText.replace(/(?<!api\/media\/)\/?audio\//g, "/api/media/audio/");
      if (newText !== oldText) {
        await writeFile(file, newText, "utf8");
        console.log("Updated:", file);
      }
    }
  }
}
await walk("src/data/voice");
