import type { DbClient } from "@/shared/supabase/types";
import type { MessageRepository } from "../domain/message-repository";

/** Needs a service-role client: `messages` has no policies for anon. */
export function createSupabaseMessageRepository(
  db: DbClient,
): MessageRepository {
  return {
    async save(message) {
      const { data, error } = await db
        .from("messages")
        .insert({
          name: message.name,
          email: message.email,
          project_type: message.projectType,
          message: message.message,
          locale: message.locale,
          ip_hash: message.ipHash,
        })
        .select("id")
        .single();
      if (error) throw error;
      return { id: data.id };
    },

    async countRecentFrom(ipHash, since) {
      const { count, error } = await db
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("created_at", since.toISOString());
      if (error) throw error;
      return count ?? 0;
    },
  };
}
