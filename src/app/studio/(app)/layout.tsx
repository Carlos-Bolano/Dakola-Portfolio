import { getStudioMessages } from "@/modules/studio/messages";
import { countUnreadMessages } from "@/modules/studio/infrastructure/supabase-inbox-store";
import { requireArtist } from "@/modules/studio/server/auth";
import { getStudioLocale } from "@/modules/studio/server/locale";
import { StudioShell } from "@/modules/studio/ui/StudioShell";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

/** Protected area: only the signed-in artist gets past this layout. */
export default async function StudioAppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { db } = await requireArtist();
  const locale = await getStudioLocale();
  // The badge is a nicety: a failed count must never break the studio.
  const unread = await countUnreadMessages(db).catch(() => 0);
  return (
    <StudioShell
      locale={locale}
      t={getStudioMessages(locale)}
      unreadMessages={unread}
    >
      {children}
    </StudioShell>
  );
}
