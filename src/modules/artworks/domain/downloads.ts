import { isBlank } from "@/shared/i18n/fallback";
import type { Download, DownloadKind } from "./artwork";

const ORDER: readonly DownloadKind[] = ["phone", "desktop", "print"];

/** Downloads to offer: only when enabled on the artwork, enabled and with a file, in a fixed order. */
export function visibleDownloads(
  downloadsEnabled: boolean,
  rows: readonly Download[],
): Download[] {
  if (!downloadsEnabled) return [];
  return ORDER.flatMap((kind) =>
    rows.filter((r) => r.kind === kind && r.enabled && !isBlank(r.path)),
  );
}
