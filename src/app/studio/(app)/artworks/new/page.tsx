import { StudioEditorPage } from "@/modules/studio/ui/StudioSectionPage";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

/** Placeholder: the artwork editor arrives in slice 5b. */
export default function StudioNewArtworkPage() {
  return <StudioEditorPage isNew />;
}
