/**
 * Design tokens: the single source of truth. `tokens.css` mirrors
 * `cssVariables` and a unit test keeps the two in sync.
 */

export const colors = {
  cream: "#F1E8D6",
  ink: "#38291F",
  inkDeep: "#1E130C",
  paper: "#FBF6EA",
  hairline: "#C9BCA3",
  hairlineStrong: "#9C8E78",
  petrol: "#2F5D5E",
  mustard: "#D3A238",
  burntOrange: "#C4672F",
  sage: "#B9C4A3",
  dustySky: "#A9C3CB",
  plum: "#5B3B5A",
  moss: "#6E7A52",
  deepMoss: "#4F5A3A",
  coral: "#D97C6B",
  firefly: "#E8D15A",
  nightBlue: "#1C2430",
  studioOff: "#8E8272",
} as const;

export type ColorName = keyof typeof colors;

export const spacing = [4, 8, 12, 16, 24, 32, 48, 72, 112, 160] as const;

export const fonts = {
  display: "var(--font-fraunces), Georgia, serif",
  body: "var(--font-dm-sans), system-ui, sans-serif",
  mono: "var(--font-plex-mono), ui-monospace, monospace",
  hand: "var(--font-caveat), cursive",
} as const;

/** Fluid sizes use container query units, as in the design sheet. */
export const typeScale = {
  sheetTitle: "clamp(34px, 5cqw, 64px)",
  display: "clamp(40px, 6cqw, 72px)",
  sectionTitle: "clamp(30px, 4cqw, 48px)",
  lead: "24px",
  body: "16px",
  caption: "11px",
  marginalia: "28px",
  signature: "56px",
} as const;

export const tracking = {
  display: "-0.02em",
  title: "-0.015em",
  meta: "0.14em",
  metaTight: "0.12em",
} as const;

export const motion = {
  durationWash: "400ms",
  durationUnderline: "250ms",
  durationFadeUp: "600ms",
  durationReveal: "600ms",
  durationHover: "400ms",
  durationPage: "450ms",
  durationStudio: "200ms",
  stagger: "100ms",
  easeStandard: "ease",
  easeOut: "ease-out",
  easeSoft: "cubic-bezier(0.2, 0.7, 0.2, 1)",
  fadeUpDistance: "14px",
  revealScaleFrom: "0.97",
  hoverScale: "1.02",
} as const;

/** Paper grain (feTurbulence noise) used as an overlay image. */
export const grain =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .2 0 0 0 0 .15 0 0 0 0 .1 0 0 0 .9 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Hand-cut torn edge as a clip-path shape. */
export const torn =
  "polygon(0 100%, 0 55%, 4% 30%, 9% 62%, 15% 22%, 22% 50%, 28% 18%, 35% 58%, 41% 28%, 48% 52%, 55% 15%, 62% 48%, 68% 25%, 75% 60%, 81% 20%, 88% 46%, 94% 24%, 100% 52%, 100% 100%)";

function kebab(name: string): string {
  return name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

/** Every CSS custom property declared in `tokens.css`, in order. */
export const cssVariables: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    Object.entries(colors).map(([k, v]) => [`--color-${kebab(k)}`, v]),
  ),
  ...Object.fromEntries(spacing.map((n) => [`--space-${n}`, `${n}px`])),
  ...Object.fromEntries(
    Object.entries(fonts).map(([k, v]) => [`--font-${kebab(k)}`, v]),
  ),
  ...Object.fromEntries(
    Object.entries(typeScale).map(([k, v]) => [`--text-${kebab(k)}`, v]),
  ),
  ...Object.fromEntries(
    Object.entries(tracking).map(([k, v]) => [`--tracking-${kebab(k)}`, v]),
  ),
  ...Object.fromEntries(
    Object.entries(motion).map(([k, v]) => [`--${kebab(k)}`, v]),
  ),
  "--grain": grain,
  "--torn": torn,
};
