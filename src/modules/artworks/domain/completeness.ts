import { isBlank } from "@/shared/i18n/fallback";

export interface ArtworkCompletenessInput {
  readonly title: string | null;
  readonly description: string | null;
  readonly story: string | null;
}

export type CompletenessField = keyof ArtworkCompletenessInput;

const REQUIRED_FIELDS: readonly CompletenessField[] = [
  "title",
  "description",
  "story",
];

/** The fields a language still needs to be complete, in display order. */
export function missingLocaleFields(
  translation: ArtworkCompletenessInput | undefined,
): CompletenessField[] {
  return REQUIRED_FIELDS.filter((field) => isBlank(translation?.[field]));
}

/** A language is complete when title, description and story are all filled. */
export function isArtworkLocaleComplete(
  translation: ArtworkCompletenessInput | undefined,
): boolean {
  return missingLocaleFields(translation).length === 0;
}
