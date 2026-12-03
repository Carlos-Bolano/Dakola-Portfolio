import { HAT_NAMES, type HatName } from "./Hat";

/** Deterministic decorative hat for an artwork placeholder, from its plate number. */
export function hatForPlate(plateNo: number): HatName {
  const count = HAT_NAMES.length;
  return HAT_NAMES[((plateNo % count) + count) % count] ?? "party";
}
