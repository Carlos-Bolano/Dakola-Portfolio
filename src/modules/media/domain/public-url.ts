/** Public URL of a file in the `media` storage bucket. */
export function buildPublicMediaUrl(baseUrl: string, path: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  const key = path
    .replace(/^\/+/, "")
    .split("/")
    .map(encodeURIComponent)
    .join("/");
  return `${base}/storage/v1/object/public/media/${key}`;
}
