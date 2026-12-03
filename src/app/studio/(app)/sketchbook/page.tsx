import { requireArtist } from "@/modules/studio/server/auth";
import { SketchbookView } from "@/modules/studio/ui/SketchbookView";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default async function StudioSketchbookPage() {
  await requireArtist();
  return <SketchbookView />;
}
