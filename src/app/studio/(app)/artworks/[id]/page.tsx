import { ArtworkEditorPage } from "@/modules/studio/ui/ArtworkEditorPage";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default async function StudioEditArtworkPage({
  params,
}: PageProps<"/studio/artworks/[id]">) {
  const { id } = await params;
  return <ArtworkEditorPage id={id} />;
}
