import type { DbClient } from "@/shared/supabase/types";
import type { InboxStore } from "../application/admin-ports";

/** The contact inbox with the artist session (RLS: only the artist reads it). */
export function createSupabaseInboxStore(db: DbClient): InboxStore {
  return {
    async list() {
      const { data, error } = await db
        .from("messages")
        .select("id, name, email, project_type, message, read_at, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        projectType: row.project_type,
        message: row.message,
        readAt: row.read_at,
        createdAt: row.created_at,
      }));
    },
    async setRead(id, read) {
      const { data, error } = await db
        .from("messages")
        .update({ read_at: read ? new Date().toISOString() : null })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      return data.length > 0;
    },
    async remove(id) {
      const { data, error } = await db
        .from("messages")
        .delete()
        .eq("id", id)
        .select("id");
      if (error) throw error;
      return data.length > 0;
    },
  };
}

/** How many messages have not been read yet (for the nav badge). */
export async function countUnreadMessages(db: DbClient): Promise<number> {
  const { count, error } = await db
    .from("messages")
    .select("id", { count: "exact", head: true })
    .is("read_at", null);
  if (error) throw error;
  return count ?? 0;
}
