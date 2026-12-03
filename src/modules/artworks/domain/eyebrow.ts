import { formatPlateNo } from "./plate-number";

/** Line above the title: "Nº 014 · 2025 / Category", omitting what is missing. */
export function formatEyebrow(input: {
  plateNo: number;
  year: number | null;
  category: string | null;
}): string {
  const lead = [formatPlateNo(input.plateNo), input.year]
    .filter(Boolean)
    .join(" · ");
  const category = input.category?.trim();
  return category ? `${lead} / ${category}` : lead;
}
