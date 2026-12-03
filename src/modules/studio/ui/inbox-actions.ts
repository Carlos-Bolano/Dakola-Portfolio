"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseInboxStore } from "../infrastructure/supabase-inbox-store";
import { requireArtistAction, UUID } from "../server/action-guard";

export interface InboxActionResult {
  readonly ok: boolean;
}

/** The nav badge lives in the studio layout: refresh it with the list. */
function refreshInbox() {
  revalidatePath("/studio", "layout");
}

/** Marks one message read or unread. */
export async function setMessageReadAction(
  id: string,
  read: boolean,
): Promise<InboxActionResult> {
  const artist = await requireArtistAction();
  if (!UUID.test(String(id)) || typeof read !== "boolean") return { ok: false };
  try {
    const updated = await createSupabaseInboxStore(artist.db).setRead(id, read);
    if (updated) refreshInbox();
    return { ok: updated };
  } catch {
    return { ok: false };
  }
}

/** Deletes one message for good. */
export async function deleteMessageAction(
  id: string,
): Promise<InboxActionResult> {
  const artist = await requireArtistAction();
  if (!UUID.test(String(id))) return { ok: false };
  try {
    const deleted = await createSupabaseInboxStore(artist.db).remove(id);
    if (deleted) refreshInbox();
    return { ok: deleted };
  } catch {
    return { ok: false };
  }
}
