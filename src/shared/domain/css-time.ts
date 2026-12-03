/** A CSS time value ("450ms", "0.45s") in milliseconds, or `fallback`. */
export function parseCssTime(value: string, fallback: number): number {
  const match = /^(-?\d*\.?\d+)\s*(ms|s)?$/.exec(value.trim());
  if (!match) return fallback;
  const amount = Number(match[1]);
  return match[2] === "s" ? amount * 1000 : amount;
}
