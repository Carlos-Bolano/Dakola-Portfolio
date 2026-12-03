import { getStudioMessages } from "@/modules/studio/messages";
import { requireArtist } from "@/modules/studio/server/auth";
import { getStudioLocale } from "@/modules/studio/server/locale";
import { StudioShell } from "@/modules/studio/ui/StudioShell";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

/** Protected area: only the signed-in artist gets past this layout. */
export default async function StudioAppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireArtist();
  const locale = await getStudioLocale();
  return (
    <StudioShell locale={locale} t={getStudioMessages(locale)}>
      {children}
    </StudioShell>
  );
}
