import "server-only";
import { createServiceSupabase } from "@/shared/supabase/service";
import type { DbClient } from "@/shared/supabase/types";
import type {
  MediaStore,
  OriginalStore,
  UploadSigner,
} from "../application/ports";

/**
 * Signed upload URLs for the private `originals` bucket, created with the
 * artist session: storage RLS lets only the artist insert there.
 */
export function createUploadSigner(db: DbClient): UploadSigner {
  return {
    async sign(path) {
      const { data, error } = await db.storage
        .from("originals")
        .createSignedUploadUrl(path);
      if (error || !data) return null;
      return { token: data.token };
    },
  };
}

/**
 * Both stores use the service role (trusted server code, only reached after the
 * artist check): the pipeline reads the private bucket and writes the public one.
 */
export function createOriginalStore(): OriginalStore {
  const storage = createServiceSupabase().storage.from("originals");
  return {
    async download(path) {
      const { data, error } = await storage.download(path);
      if (error || !data) return null;
      return new Uint8Array(await data.arrayBuffer());
    },
    async remove(paths) {
      if (paths.length === 0) return;
      const { error } = await storage.remove([...paths]);
      if (error) throw error;
    },
  };
}

export function createMediaStore(): MediaStore {
  const storage = createServiceSupabase().storage.from("media");
  return {
    async upload(path, bytes, contentType) {
      const { error } = await storage.upload(path, bytes, {
        contentType,
        upsert: true,
        // Paths carry the image id and width, so a file never changes in place.
        cacheControl: "31536000",
      });
      if (error) throw error;
    },
    async remove(paths) {
      if (paths.length === 0) return;
      const { error } = await storage.remove([...paths]);
      if (error) throw error;
    },
  };
}
