import { getStudioMessages } from "../messages";
import { requireArtist } from "../server/auth";
import { getStudioLocale } from "../server/locale";
import { StudioPlaceholder } from "./StudioPlaceholder";

type Section = "dashboard" | "collections" | "analytics" | "settings";

/** A studio section a later phase builds; keeps the guard on the page itself. */
export async function StudioSectionPage({ section }: { section: Section }) {
  // Layouts do not re-run on client navigation, so every page checks too.
  await requireArtist();
  const t = getStudioMessages(await getStudioLocale());
  return (
    <StudioPlaceholder title={t.nav[section]} note={t.placeholder[section]} />
  );
}

/** Placeholder for the artwork editor (slice 5b). */
export async function StudioEditorPage({ isNew }: { isNew: boolean }) {
  await requireArtist();
  const t = getStudioMessages(await getStudioLocale());
  return (
    <StudioPlaceholder
      title={isNew ? t.editor.newTitle : t.nav.artworks}
      note={t.editor.soon}
      back={t.placeholder.back}
    />
  );
}
