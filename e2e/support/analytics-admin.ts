import { createClient } from "@supabase/supabase-js";
import { localSupabase } from "./local-supabase";

/** Service-role reads of `events`, the ground truth the studio numbers are checked against. */
function admin() {
  const { url, serviceRoleKey } = localSupabase();
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface EventCounts {
  views: number;
  downloads: number;
}

async function count(
  kind: "view" | "download",
  filter: { artworkId?: string; since?: Date; downloadKind?: string },
): Promise<number> {
  let query = admin()
    .from("events")
    .select("id", { count: "exact", head: true })
    .eq("kind", kind);
  if (filter.artworkId) query = query.eq("artwork_id", filter.artworkId);
  if (filter.downloadKind)
    query = query.eq("download_kind", filter.downloadKind);
  if (filter.since) query = query.gte("created_at", filter.since.toISOString());
  const { count: total, error } = await query;
  if (error) throw error;
  return total ?? 0;
}

/** Stored event counts: all of them, one artwork's, or those since a moment. */
export async function eventCounts(
  filter: { artworkId?: string; since?: Date } = {},
): Promise<EventCounts> {
  const [views, downloads] = await Promise.all([
    count("view", filter),
    count("download", filter),
  ]);
  return { views, downloads };
}

export function downloadsOfKind(
  artworkId: string,
  downloadKind: "phone" | "desktop" | "print",
): Promise<number> {
  return count("download", { artworkId, downloadKind });
}

/** Every session hash stored for an artwork (to prove raw ids are never kept). */
export async function sessionHashesFor(artworkId: string): Promise<string[]> {
  const { data, error } = await admin()
    .from("events")
    .select("session_hash")
    .eq("artwork_id", artworkId);
  if (error) throw error;
  return data.map((row) => row.session_hash);
}

/** Highest per-artwork view count, for the "top work" list. */
export async function mostViews(): Promise<number> {
  const per = new Map<string, number>();
  const page = 1000; // PostgREST's default row cap
  for (let from = 0; ; from += page) {
    const { data, error } = await admin()
      .from("events")
      .select("artwork_id")
      .eq("kind", "view")
      .not("artwork_id", "is", null)
      .order("id")
      .range(from, from + page - 1);
    if (error) throw error;
    for (const row of data) {
      per.set(row.artwork_id!, (per.get(row.artwork_id!) ?? 0) + 1);
    }
    if (data.length < page) break;
  }
  return Math.max(0, ...per.values());
}

/** How many artworks exist (drafts included): the dashboard's "total illustrations". */
export async function artworkCount(): Promise<number> {
  const { count: total, error } = await admin()
    .from("artworks")
    .select("id", { count: "exact", head: true });
  if (error) throw error;
  return total ?? 0;
}

/** Points a download row at another path; returns the previous one (to restore it). */
export async function setDownloadPath(
  artworkId: string,
  kind: "phone" | "desktop" | "print",
  path: string,
): Promise<string> {
  const { data, error } = await admin()
    .from("downloads")
    .select("path")
    .eq("artwork_id", artworkId)
    .eq("kind", kind)
    .single();
  if (error) throw error;
  const { error: updateError } = await admin()
    .from("downloads")
    .update({ path })
    .eq("artwork_id", artworkId)
    .eq("kind", kind);
  if (updateError) throw updateError;
  return data.path;
}
