import { formatPlateNo } from "./plate-number";

/** Small line above the title of an artwork card; the label carries "Nº". */
export function ogEyebrow(plateNo: number): string {
  return formatPlateNo(plateNo);
}
