import { toInboxItems } from "../domain/inbox";
import { createSupabaseInboxStore } from "../infrastructure/supabase-inbox-store";
import { getStudioMessages } from "../messages";
import { requireArtist } from "../server/auth";
import { getStudioLocale } from "../server/locale";
import { MessagesList } from "./MessagesList";

/** The contact inbox, newest first. */
export async function MessagesView() {
  const { db } = await requireArtist();
  const locale = await getStudioLocale();
  const t = getStudioMessages(locale).messages;
  const rows = await createSupabaseInboxStore(db).list();
  return (
    <MessagesList
      initial={toInboxItems(rows, { locale, topics: t.topics })}
      t={t}
    />
  );
}
