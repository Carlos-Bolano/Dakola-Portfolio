import { isBlank } from "@/shared/i18n/fallback";

export interface SketchCompletenessInput {
  readonly caption: string | null;
}

/** A sketch language is complete when the caption is filled. */
export function isSketchLocaleComplete(
  translation: SketchCompletenessInput | undefined,
): boolean {
  return translation !== undefined && !isBlank(translation.caption);
}
