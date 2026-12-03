import { requireArtist } from "@/modules/studio/server/auth";
import { ArtworksView } from "@/modules/studio/ui/ArtworksView";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default async function StudioArtworksPage() {
  await requireArtist();
  return <ArtworksView />;
}
