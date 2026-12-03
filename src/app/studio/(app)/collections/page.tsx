import { requireArtist } from "@/modules/studio/server/auth";
import { CollectionsView } from "@/modules/studio/ui/CollectionsView";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default async function StudioCollectionsPage() {
  await requireArtist();
  return <CollectionsView />;
}
