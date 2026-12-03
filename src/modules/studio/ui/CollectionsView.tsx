import { listCollectionsForStudio } from "../infrastructure/supabase-collection-admin-store";
import { getStudioMessages } from "../messages";
import { requireArtist } from "../server/auth";
import { getStudioLocale } from "../server/locale";
import { CollectionsManager } from "./CollectionsManager";

/** Collection management: list, reorder, publish, and the selected editor. */
export async function CollectionsView() {
  const { db } = await requireArtist();
  const locale = await getStudioLocale();
  const collections = await listCollectionsForStudio(db);
  return (
    <CollectionsManager
      initial={collections}
      locale={locale}
      t={getStudioMessages(locale).collections}
    />
  );
}
