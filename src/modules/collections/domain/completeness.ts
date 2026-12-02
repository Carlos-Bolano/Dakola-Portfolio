import { isBlank } from "@/shared/i18n/fallback";

export interface CollectionCompletenessInput {
  readonly name: string | null;
  readonly description: string | null;
}

/** A collection language is complete when name and description are filled. */
export function isCollectionLocaleComplete(
  translation: CollectionCompletenessInput | undefined,
): boolean {
  return (
    translation !== undefined &&
    !isBlank(translation.name) &&
    !isBlank(translation.description)
  );
}
