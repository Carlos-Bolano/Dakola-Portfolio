import { requireArtist } from "@/modules/studio/server/auth";
import { SettingsView } from "@/modules/studio/ui/SettingsView";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default async function StudioSettingsPage() {
  await requireArtist();
  return <SettingsView />;
}
