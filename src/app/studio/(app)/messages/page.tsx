import { requireArtist } from "@/modules/studio/server/auth";
import { MessagesView } from "@/modules/studio/ui/MessagesView";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default async function StudioMessagesPage() {
  await requireArtist();
  return <MessagesView />;
}
