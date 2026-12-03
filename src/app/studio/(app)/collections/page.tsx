import { StudioSectionPage } from "@/modules/studio/ui/StudioSectionPage";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default function StudioCollectionsPage() {
  return <StudioSectionPage section="collections" />;
}
