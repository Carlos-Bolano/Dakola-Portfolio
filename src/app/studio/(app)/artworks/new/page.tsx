import { ArtworkEditorPage } from "@/modules/studio/ui/ArtworkEditorPage";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default function StudioNewArtworkPage() {
  return <ArtworkEditorPage id={null} />;
}
