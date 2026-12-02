/** Formats a plate number as shown on specimen plates: "Nº 014". */
export function formatPlateNo(plateNo: number): string {
  if (!Number.isInteger(plateNo) || plateNo < 1) {
    throw new RangeError(
      `Plate number must be a positive integer, got ${plateNo}`,
    );
  }
  return `Nº ${String(plateNo).padStart(3, "0")}`;
}
