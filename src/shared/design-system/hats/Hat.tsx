import type { CSSProperties, ReactElement } from "react";
import { WOBBLE_FILTER_ID } from "./WobbleFilter";

export const HAT_NAMES = ["party", "cap", "witch", "bucket", "scarf"] as const;
export type HatName = (typeof HAT_NAMES)[number];

export const HAT_LABELS: Readonly<Record<HatName, string>> = {
  party: "Party hat",
  cap: "Flat cap",
  witch: "Witch hat",
  bucket: "Bucket hat",
  scarf: "Headscarf",
};

const HAT_SHAPES: Readonly<Record<HatName, ReactElement>> = {
  party: (
    <>
      <path d="M12 4 L18.6 19.4 Q12.2 21.6 5.2 19.6 Z" />
      <circle cx="12" cy="3.4" r="1.9" />
    </>
  ),
  cap: (
    <path d="M4 16 Q4.5 7.5 12 7.2 Q18 7.4 18.6 15.6 L22.5 16.4 Q22 18.6 18 18 L4.2 17.6 Z" />
  ),
  witch: (
    <path d="M12.6 2 Q11 9 16.2 15.8 L22.4 17.6 Q12 22 1.6 17.8 L7.6 15.8 Q9.4 8 12.6 2 Z" />
  ),
  bucket: (
    <path d="M7.4 6.4 Q12 5 16.8 6.6 L18.4 14.2 L22 17.4 Q12 20.6 2 17.2 L5.8 14 Z" />
  ),
  scarf: (
    <path d="M12 4 Q19.4 4.6 19.8 13 Q19 16 17.8 19.6 L15.6 15.4 Q12 13 8.2 15.6 Q6 17.8 5.4 20 Q3.4 12 5.2 8.4 Q7.6 4.2 12 4 Z" />
  ),
};

export interface HatProps {
  name: HatName;
  /** CSS size of the square svg. Defaults to 1em. */
  size?: number | string;
  /** Apply the hand-drawn wobble filter (needs <WobbleFilter /> mounted). */
  wobble?: boolean;
  /** Accessible name. Hats are decorative (aria-hidden) unless this is set. */
  title?: string;
  className?: string;
  style?: CSSProperties;
}

/** A hat silhouette filled with `currentColor`. */
export function Hat({
  name,
  size = "1em",
  wobble = true,
  title,
  className,
  style,
}: HatProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      className={className}
      style={{
        filter: wobble ? `url(#${WOBBLE_FILTER_ID})` : undefined,
        ...style,
      }}
      {...(title
        ? { role: "img", "aria-label": title }
        : { "aria-hidden": true, focusable: false })}
    >
      {HAT_SHAPES[name]}
    </svg>
  );
}

type NamedHatProps = Omit<HatProps, "name">;

export const PartyHat = (props: NamedHatProps) => (
  <Hat name="party" {...props} />
);
export const FlatCapHat = (props: NamedHatProps) => (
  <Hat name="cap" {...props} />
);
export const WitchHat = (props: NamedHatProps) => (
  <Hat name="witch" {...props} />
);
export const BucketHat = (props: NamedHatProps) => (
  <Hat name="bucket" {...props} />
);
export const HeadscarfHat = (props: NamedHatProps) => (
  <Hat name="scarf" {...props} />
);
