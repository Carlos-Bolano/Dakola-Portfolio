/** Design values (is.sketchbook): card width and drop (px) for the nine designed sketches. */
const WIDTHS = [240, 200, 280, 220, 210, 260, 200, 300, 180] as const;
const OFFSETS = [0, 40, 8, 56, 16, 48, 0, 32, 64] as const;

export interface SketchLayout {
  readonly width: number;
  readonly offset: number;
}

/** Intentional irregularity: each position has its own width and drop, cycling. */
export function sketchLayout(index: number): SketchLayout {
  return {
    width: WIDTHS[index % WIDTHS.length] as number,
    offset: OFFSETS[index % OFFSETS.length] as number,
  };
}
