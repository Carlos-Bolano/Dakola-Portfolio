import { createClient } from "@supabase/supabase-js";
import { localSupabase } from "./local-supabase";

/** Service-role access to `messages` for test setup and teardown only. */
function admin() {
  const { url, serviceRoleKey } = localSupabase();
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const created: string[] = [];

/** A fresh address; remembered so teardown deletes only this worker's rows. */
export function uniqueEmail(label: string): string {
  const email = `e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.test`;
  created.push(email);
  return email;
}

export async function messagesFrom(email: string) {
  const { data, error } = await admin()
    .from("messages")
    .select("name, email, project_type, message, locale, ip_hash")
    .eq("email", email);
  if (error) throw error;
  return data;
}

export async function deleteCreatedMessages(): Promise<void> {
  if (created.length === 0) return;
  const { error } = await admin()
    .from("messages")
    .delete()
    .in("email", created);
  if (error) throw error;
}

/** Inserts an unread message (service role), so the studio nav shows its badge. */
export async function insertUnreadMessage(label: string): Promise<void> {
  const email = uniqueEmail(label);
  const { error } = await admin().from("messages").insert({
    name: "Layout Tester",
    email,
    project_type: "A commission",
    message: "A message that keeps the unread badge visible.",
  });
  if (error) throw error;
}
