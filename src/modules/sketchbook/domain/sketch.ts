import type { Room } from "@/shared/design-system/rooms";
import type { Ratio } from "@/shared/domain/ratio";
import type { Locale } from "@/shared/i18n/locale";

export interface Sketch {
  readonly id: string;
  readonly ratio: Ratio;
  readonly room: Room;
  readonly tape: boolean;
  readonly sort: number;
  readonly published: boolean;
  readonly createdAt: string;
}

export interface SketchTranslation {
  readonly locale: Locale;
  readonly caption: string;
  readonly alt: string;
}

export interface SketchRecord {
  readonly sketch: Sketch;
  readonly translations: Partial<Record<Locale, SketchTranslation>>;
  /** Public image variants (width to path); empty until an image is uploaded. */
  readonly variants: Readonly<Record<string, string>>;
}
