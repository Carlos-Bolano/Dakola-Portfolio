import type {
  ArtworkStatus,
  DownloadKind,
  ImageKind,
} from "@/modules/artworks/domain/artwork";
import type { Room } from "@/shared/design-system/rooms";
import type { Ratio } from "@/shared/domain/ratio";
import type { Locale } from "@/shared/i18n/locale";
import type { LocaleFields } from "../domain/artwork-form";
import type { ImageTextsInput } from "../domain/image-texts";

/** Thrown by a store when a unique value (slug or plate number) is already taken. */
export class UniqueConflictError extends Error {
  constructor() {
    super("unique value already taken");
    this.name = "UniqueConflictError";
  }
}

/** Artwork columns the editor writes. */
export interface ArtworkFields {
  readonly plateNo: number;
  readonly year: number | null;
  readonly collectionId: string | null;
  readonly dimensions: string | null;
  readonly status: ArtworkStatus;
  readonly publishedAt: string | null;
  readonly showProcess: boolean;
  readonly showInspiration: boolean;
  readonly showArtistNote: boolean;
  readonly downloadsEnabled: boolean;
}

export interface ExistingArtwork {
  readonly plateNo: number;
  readonly status: ArtworkStatus;
  readonly publishedAt: string | null;
  readonly downloadsEnabled: boolean;
  readonly hasMainImage: boolean;
}

/** Persistence for the artwork editor's save (artist session, RLS enforced). */
export interface ArtworkEditorStore {
  findArtwork(id: string): Promise<ExistingArtwork | null>;
  nextPlateNo(): Promise<number>;
  nextSort(): Promise<number>;
  /** The artwork that owns this slug in this language, if any. */
  slugOwner(locale: Locale, slug: string): Promise<string | null>;
  plateOwner(plateNo: number): Promise<string | null>;
  create(input: {
    fields: ArtworkFields;
    room: Room;
    sort: number;
    translations: Record<Locale, LocaleFields>;
  }): Promise<string>;
  update(
    id: string,
    input: {
      fields: ArtworkFields;
      translations: Record<Locale, LocaleFields>;
    },
  ): Promise<void>;
  saveImageTexts(
    artworkId: string,
    texts: readonly ImageTextsInput[],
  ): Promise<void>;
}

export interface ImageRecord {
  readonly id: string;
  readonly kind: ImageKind;
  readonly sort: number;
  readonly originalPath: string | null;
  readonly variants: Readonly<Record<string, string>>;
}

export interface DownloadRecord {
  readonly kind: DownloadKind;
  readonly path: string;
}

/** Image and download rows for the media pipeline (artist session, RLS enforced). */
export interface ImageStore {
  artworkExists(artworkId: string): Promise<boolean>;
  downloadsEnabled(artworkId: string): Promise<boolean>;
  listImages(artworkId: string): Promise<ImageRecord[]>;
  insertImage(row: {
    id: string;
    artworkId: string;
    kind: ImageKind;
    sort: number;
    originalPath: string;
    variants: Record<string, string>;
    width: number;
    height: number;
  }): Promise<void>;
  deleteImage(imageId: string): Promise<boolean>;
  setSort(updates: readonly { id: string; sort: number }[]): Promise<void>;
  setRatio(artworkId: string, ratio: Ratio): Promise<void>;
  listDownloads(artworkId: string): Promise<DownloadRecord[]>;
  upsertDownloads(
    artworkId: string,
    rows: readonly DownloadRecord[],
  ): Promise<void>;
  deleteDownloads(artworkId: string): Promise<void>;
}

/** Private `originals` bucket (service role). */
export interface OriginalStore {
  download(path: string): Promise<Uint8Array | null>;
  remove(paths: readonly string[]): Promise<void>;
}

/** Public `media` bucket (service role). */
export interface MediaStore {
  upload(path: string, bytes: Uint8Array, contentType: string): Promise<void>;
  remove(paths: readonly string[]): Promise<void>;
}

export interface WallpaperSpec {
  readonly width: number;
  readonly height: number;
  readonly fit: "cover" | "inside";
  readonly quality: number;
}

/** Image decoding and resizing (sharp in production). */
export interface ImageProcessor {
  /** Pixel size as displayed (EXIF orientation applied); null when it is not a readable image. */
  inspect(bytes: Uint8Array): Promise<{ width: number; height: number } | null>;
  webp(bytes: Uint8Array, width: number): Promise<Uint8Array>;
  wallpaper(bytes: Uint8Array, spec: WallpaperSpec): Promise<Uint8Array>;
}

/** Signed upload URLs for the private `originals` bucket (artist session). */
export interface UploadSigner {
  sign(path: string): Promise<{ token: string } | null>;
}
