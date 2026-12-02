/**
 * Hand-drawn underline stroke. The parent controls the draw-in by animating
 * `clip-path` (see `.ds-draw` keyframes in motion.css), left to right.
 */
export function HandUnderline({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 8"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path
        d="M2 5 Q18 1.5 34 4.5 T66 4 T98 3.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
