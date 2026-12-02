import type { SketchRecord } from "./sketch";

/** Read port for the public site. Only published sketches are returned. */
export interface SketchRepository {
  /** Ordered by sort. */
  listPublished(): Promise<readonly SketchRecord[]>;
}
