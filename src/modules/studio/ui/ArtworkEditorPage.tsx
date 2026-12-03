import Link from "next/link";
import { loadArtworkEditor } from "../infrastructure/supabase-artwork-editor-store";
import { getStudioMessages } from "../messages";
import { requireArtist } from "../server/auth";
import { getStudioLocale } from "../server/locale";
import { ArtworkEditor } from "./ArtworkEditor";
import styles from "./StudioPlaceholder.module.css";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The artwork editor: `id` null is a new artwork. */
export async function ArtworkEditorPage({ id }: { id: string | null }) {
  // Layouts do not re-run on client navigation, so every page checks too.
  const { db } = await requireArtist();
  const locale = await getStudioLocale();
  const t = getStudioMessages(locale);

  const data =
    id !== null && !UUID.test(id)
      ? null
      : await loadArtworkEditor(db, id, locale);

  if (!data) {
    return (
      <div>
        <Link href="/studio/artworks" className={styles.back}>
          {t.editor.back}
        </Link>
        <h1 className={styles.title}>{t.nav.artworks}</h1>
        <p className={styles.note}>{t.editor.notFound}</p>
      </div>
    );
  }

  return (
    <ArtworkEditor
      // A new artwork becomes a saved one, and the next new one has a new plate
      // number: either way, start the editor over from stored data.
      key={data.id ?? `new-${data.suggestedPlateNo}`}
      artworkId={data.id}
      initialForm={data.form}
      initialImages={data.images}
      suggestedPlateNo={data.suggestedPlateNo}
      collections={data.collections}
      t={t.editor}
      statusLabels={{
        draft: t.artworks.draft,
        published: t.artworks.published,
      }}
    />
  );
}
