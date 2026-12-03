import { listSketchesForStudio } from "../infrastructure/supabase-sketch-store";
import { getStudioMessages } from "../messages";
import { requireArtist } from "../server/auth";
import { getStudioLocale } from "../server/locale";
import { SketchbookManager } from "./SketchbookManager";

/** Sketchbook screen: add a sketch (picture and caption) and manage the rest. */
export async function SketchbookView() {
  const { db } = await requireArtist();
  const t = getStudioMessages(await getStudioLocale());
  const sketches = await listSketchesForStudio(db);
  return (
    <SketchbookManager
      initial={sketches}
      roomNames={t.collections.roomNames}
      t={t.sketchbook}
    />
  );
}
