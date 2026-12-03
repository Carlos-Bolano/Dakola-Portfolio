import type { Room } from "@/shared/design-system/rooms";
import type { Ratio } from "@/shared/domain/ratio";
import type { SketchTextsByLocale } from "./sketch-form";

/** One sketch as the studio lists it (hidden ones included). */
export interface StudioSketch {
  readonly id: string;
  readonly ratio: Ratio;
  readonly room: Room;
  readonly tape: boolean;
  readonly published: boolean;
  readonly texts: SketchTextsByLocale;
  /** Width in pixels mapped to a public path; empty without an image. */
  readonly variants: Readonly<Record<string, string>>;
}
