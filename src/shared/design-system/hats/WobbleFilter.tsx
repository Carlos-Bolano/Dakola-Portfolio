export const WOBBLE_FILTER_ID = "ds-wobble";

/**
 * Hidden SVG defs with the turbulence displacement filter that gives hats
 * and hand-drawn strokes their wobble. Render once near the document root.
 */
export function WobbleFilter() {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
      style={{ position: "absolute" }}
    >
      <filter id={WOBBLE_FILTER_ID}>
        <feTurbulence
          type="fractalNoise"
          baseFrequency=".7"
          numOctaves="2"
          result="t"
        />
        <feDisplacementMap in="SourceGraphic" in2="t" scale="1.1" />
      </filter>
    </svg>
  );
}
