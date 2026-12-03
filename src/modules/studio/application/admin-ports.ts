import type { Locale } from "@/shared/i18n/locale";
import type { CollectionDraft } from "../domain/collection-form";
import type { MessageSource } from "../domain/inbox";
import type { SettingsDraft } from "../domain/settings-form";
import type { SketchDraft, SketchTextsByLocale } from "../domain/sketch-form";
import type { Ratio } from "@/shared/domain/ratio";
import type { Room } from "@/shared/design-system/rooms";

/** Persistence for collection management (artist session, RLS enforced). */
export interface CollectionAdminStore {
  exists(id: string): Promise<boolean>;
  /** The collection that owns this slug in this language, if any. */
  slugOwner(locale: Locale, slug: string): Promise<string | null>;
  /** Every artwork (drafts too) that belongs to the collection. */
  artworkIdsOf(collectionId: string): Promise<string[]>;
  hasEnglishName(collectionId: string): Promise<boolean>;
  /** Collection ids in display order. */
  listIds(): Promise<string[]>;
  nextDisplayOrder(): Promise<number>;
  create(input: {
    draft: CollectionDraft;
    displayOrder: number;
  }): Promise<string>;
  update(id: string, draft: CollectionDraft): Promise<void>;
  setDisplayOrder(
    updates: readonly { id: string; sort: number }[],
  ): Promise<void>;
  setPublished(id: string, published: boolean): Promise<void>;
  remove(id: string): Promise<boolean>;
}

export interface SketchImageRow {
  readonly original_path: string | null;
  readonly variants: unknown;
}

/** Persistence for the sketchbook (artist session, RLS enforced). */
export interface SketchStore {
  exists(id: string): Promise<boolean>;
  nextSort(): Promise<number>;
  /** Sketch ids in display order. */
  listIds(): Promise<string[]>;
  /** Writes the sketch, its translations and its image together, or nothing. */
  create(input: {
    id: string;
    ratio: Ratio;
    room: Room;
    sort: number;
    published: boolean;
    texts: SketchTextsByLocale;
    image: {
      id: string;
      originalPath: string;
      variants: Record<string, string>;
      width: number;
      height: number;
    };
  }): Promise<void>;
  update(id: string, draft: SketchDraft): Promise<boolean>;
  setSort(updates: readonly { id: string; sort: number }[]): Promise<void>;
  imagesOf(id: string): Promise<SketchImageRow[]>;
  remove(id: string): Promise<boolean>;
}

/** Persistence for the settings form (artist session, RLS enforced). */
export interface SettingsStore {
  save(draft: SettingsDraft): Promise<void>;
}

/** The studio inbox (artist session, RLS enforced). */
export interface InboxStore {
  list(): Promise<MessageSource[]>;
  setRead(id: string, read: boolean): Promise<boolean>;
  remove(id: string): Promise<boolean>;
}
