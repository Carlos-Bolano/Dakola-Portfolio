import { missingLocaleFields } from "@/modules/artworks/domain/completeness";
import { isBlank } from "@/shared/i18n/fallback";

/** What an artwork still needs before it can be published. */
export type PublishRequirement =
  "title" | "description" | "story" | "mainImage" | "mainAlt";

export interface PublishReadinessInput {
  /** English text: the language every visitor can fall back to. */
  readonly en: {
    readonly title: string;
    readonly description: string;
    readonly story: string;
    /** Alt text of the main image. */
    readonly alt: string;
  };
  readonly hasMainImage: boolean;
}

/**
 * English complete (the shared "language complete" rule), a main image, and
 * alt text for that image. Spanish is never required: it falls back to English.
 */
export function missingForPublish(
  input: PublishReadinessInput,
): PublishRequirement[] {
  const missing: PublishRequirement[] = missingLocaleFields(input.en);
  if (!input.hasMainImage) missing.push("mainImage");
  if (isBlank(input.en.alt)) missing.push("mainAlt");
  return missing;
}
