import { isBlank } from "@/shared/i18n/fallback";

export interface ArtworkCompletenessInput {
  readonly title: string | null;
  readonly description: string | null;
  readonly story: string | null;
}

/** A language is complete when title, description and story are all filled. */
export function isArtworkLocaleComplete(
  translation: ArtworkCompletenessInput | undefined,
): boolean {
  return (
    translation !== undefined &&
    !isBlank(translation.title) &&
    !isBlank(translation.description) &&
    !isBlank(translation.story)
  );
}
