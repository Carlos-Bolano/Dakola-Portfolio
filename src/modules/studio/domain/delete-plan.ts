/** Storage objects to remove when an artwork is deleted, per bucket. */
export interface DeletePlan {
  /** Private `originals` bucket. */
  readonly originals: readonly string[];
  /** Public `media` bucket: image variants and download files. */
  readonly media: readonly string[];
}

export interface DeletePlanInput {
  readonly images: readonly {
    readonly original_path: string | null;
    readonly variants: unknown;
  }[];
  readonly downloads: readonly { readonly path: string }[];
}

function usable(path: unknown): path is string {
  return typeof path === "string" && path.trim() !== "";
}

export function buildDeletePlan({
  images,
  downloads,
}: DeletePlanInput): DeletePlan {
  const originals = new Set<string>();
  const media = new Set<string>();

  for (const image of images) {
    if (usable(image.original_path)) originals.add(image.original_path);
    const variants = image.variants;
    if (typeof variants === "object" && variants !== null) {
      for (const path of Object.values(variants)) {
        if (usable(path)) media.add(path);
      }
    }
  }
  for (const download of downloads) {
    if (usable(download.path)) media.add(download.path);
  }

  return { originals: [...originals], media: [...media] };
}
