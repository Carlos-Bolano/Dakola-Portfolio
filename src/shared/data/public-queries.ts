import { cacheLife, cacheTag } from "next/cache";
import { createSupabaseArtworkRepository } from "@/modules/artworks/infrastructure/supabase-artwork-repository";
import { createSupabaseCollectionRepository } from "@/modules/collections/infrastructure/supabase-collection-repository";
import { createSupabaseSketchRepository } from "@/modules/sketchbook/infrastructure/supabase-sketch-repository";
import { createSupabaseSettingsRepository } from "@/modules/settings/infrastructure/supabase-settings-repository";
import type { Locale } from "@/shared/i18n/locale";
import { createPublicSupabase } from "@/shared/supabase/public";

/**
 * Cached public reads. Pages built on these stay static and are refreshed by
 * `revalidateTag` when content is published (Phase 5).
 */

export async function getSettings() {
  "use cache";
  cacheTag("settings");
  cacheLife("hours");
  return createSupabaseSettingsRepository(createPublicSupabase()).get();
}

export async function getArtworkBySlug(locale: Locale, slug: string) {
  "use cache";
  cacheTag("artworks");
  cacheLife("hours");
  return createSupabaseArtworkRepository(
    createPublicSupabase(),
  ).findPublishedBySlug(locale, slug);
}

export async function listPublishedArtworks() {
  "use cache";
  cacheTag("artworks");
  cacheLife("hours");
  return createSupabaseArtworkRepository(
    createPublicSupabase(),
  ).listPublished();
}

export async function getCollectionBySlug(locale: Locale, slug: string) {
  "use cache";
  cacheTag("collections");
  cacheLife("hours");
  return createSupabaseCollectionRepository(
    createPublicSupabase(),
  ).findPublishedBySlug(locale, slug);
}

export async function listPublishedCollections() {
  "use cache";
  cacheTag("collections");
  cacheLife("hours");
  return createSupabaseCollectionRepository(
    createPublicSupabase(),
  ).listPublished();
}

export async function listPublishedSketches() {
  "use cache";
  cacheTag("sketches");
  cacheLife("hours");
  return createSupabaseSketchRepository(createPublicSupabase()).listPublished();
}
