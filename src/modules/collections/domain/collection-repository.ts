import type { Locale } from "@/shared/i18n/locale";
import type { CollectionRecord } from "./collection";

/** Read port for the public site. Only published collections are returned. */
export interface CollectionRepository {
  /** Ordered by display order. */
  listPublished(): Promise<readonly CollectionRecord[]>;
  findPublishedBySlug(
    locale: Locale,
    slug: string,
  ): Promise<CollectionRecord | null>;
}
