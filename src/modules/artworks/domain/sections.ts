import { isBlank } from "@/shared/i18n/fallback";

export interface SectionInput {
  readonly showProcess: boolean;
  readonly showInspiration: boolean;
  readonly showArtistNote: boolean;
  readonly downloadsEnabled: boolean;
  readonly story: string;
  readonly inspiration: string;
  readonly artistNote: string;
  readonly processImageCount: number;
  readonly detailImageCount: number;
  readonly detailRowCount: number;
  readonly downloadCount: number;
}

export interface SectionVisibility {
  readonly story: boolean;
  readonly inspiration: boolean;
  readonly process: boolean;
  readonly lookCloser: boolean;
  readonly artistNote: boolean;
  readonly details: boolean;
  readonly downloads: boolean;
}

/**
 * Sections adapt to content depth: an optional section renders only when its
 * toggle is on (where one exists) AND it has content.
 */
export function resolveSections(input: SectionInput): SectionVisibility {
  return {
    story: !isBlank(input.story),
    inspiration: input.showInspiration && !isBlank(input.inspiration),
    process: input.showProcess && input.processImageCount > 0,
    lookCloser: input.detailImageCount > 0,
    artistNote: input.showArtistNote && !isBlank(input.artistNote),
    details: input.detailRowCount > 0,
    downloads: input.downloadsEnabled && input.downloadCount > 0,
  };
}
