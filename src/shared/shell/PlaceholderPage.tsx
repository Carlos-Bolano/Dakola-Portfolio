import { getTranslations } from "next-intl/server";
import type { RoutePath } from "@/shared/i18n/routes";
import styles from "./PlaceholderPage.module.css";
import { PageFrame } from "./PageFrame";
import { staticHrefs } from "./route-alternates";

export type PlaceholderKey =
  "home" | "collections" | "sketchbook" | "about" | "contact";

/** Phase 3 stand-in for a static page: real shell, title only (Phase 4 fills it in). */
export async function PlaceholderPage({
  route,
  titleKey,
}: {
  route: RoutePath;
  titleKey: PlaceholderKey;
}) {
  const t = await getTranslations("Pages");
  return (
    <PageFrame route={route} languageHrefs={staticHrefs(route)}>
      <h1 className={styles.title}>{t(titleKey)}</h1>
    </PageFrame>
  );
}
