import type { Locale } from "@/shared/i18n/locale";
import type { ArtworkDetail, ArtworkRecord } from "./artwork";

/** Read port for the public site. Only published artworks are ever returned. */
export interface ArtworkRepository {
  /** Looks the artwork up by the slug of the given locale. */
  findPublishedBySlug(
    locale: Locale,
    slug: string,
  ): Promise<ArtworkDetail | null>;
  listPublished(): Promise<readonly ArtworkRecord[]>;
  listPublishedByCollection(
    collectionId: string,
  ): Promise<readonly ArtworkRecord[]>;
}
