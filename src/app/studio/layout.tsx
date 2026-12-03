import type { Metadata } from "next";
import { Suspense } from "react";
import { getStudioLocale } from "@/modules/studio/server/locale";
import { StudioScope } from "@/modules/studio/ui/StudioScope";
import { RootDocument } from "@/shared/shell/RootDocument";

export const metadata: Metadata = {
  title: "DAKOLA Studio",
  // The `X-Robots-Tag` header (next.config.ts) says the same for non-HTML.
  robots: { index: false, follow: false, nocache: true },
};

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

/**
 * The studio lives outside the locale tree with its own root layout. Everything
 * here depends on the signed-in artist, so it streams in behind Suspense and is
 * never prerendered with user data. `<html lang>` follows the studio language
 * (cookie, then browser), which is why the root layout itself is per request.
 */
export default async function StudioRootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getStudioLocale();
  return (
    <RootDocument lang={locale}>
      <Suspense fallback={null}>
        <StudioScope>{children}</StudioScope>
      </Suspense>
    </RootDocument>
  );
}
