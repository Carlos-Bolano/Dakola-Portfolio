import type { CSSProperties } from "react";
import { Hat, type HatName } from "../hats/Hat";
import { type Room, ROOM_BLOCK_COLOR } from "../rooms";
import styles from "./ArtworkPlaceholder.module.css";
import { cx } from "./cx";

export const ARTWORK_RATIOS = ["3/4", "1/1", "4/3", "2/3"] as const;
export type ArtworkRatio = (typeof ARTWORK_RATIOS)[number];

export interface ArtworkPlaceholderProps {
  room: Room;
  ratio?: ArtworkRatio;
  /** Paper-tag label, e.g. "ARTWORK · Nº 014 · portrait". Omit for a blank block. */
  label?: string;
  /** Faint hat silhouette in the corner. */
  hat?: HatName;
  /** "hero" sets the tag further in and uncut, as on the artwork page. */
  variant?: "plate" | "hero";
  /** Scale 1.02 on hover. */
  interactive?: boolean;
  className?: string;
}

/** Grainy flat room-color block standing in for artwork. */
export function ArtworkPlaceholder({
  room,
  ratio = "3/4",
  label,
  hat,
  variant = "plate",
  interactive = false,
  className,
}: ArtworkPlaceholderProps) {
  const style = {
    aspectRatio: ratio.replace("/", " / "),
    "--block": ROOM_BLOCK_COLOR[room],
  } as CSSProperties;

  return (
    <div
      className={cx(
        styles.block,
        variant === "hero" && styles.hero,
        interactive && "ds-hover-scale",
        className,
      )}
      style={style}
      data-room={room}
    >
      <div className={styles.grain} />
      {hat ? <Hat name={hat} size="100%" className={styles.hat} /> : null}
      {label ? <span className={styles.tag}>{label}</span> : null}
    </div>
  );
}
