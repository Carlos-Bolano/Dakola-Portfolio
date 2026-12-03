import type { ReactNode } from "react";
import { getStudioLocale } from "../server/locale";
import styles from "./StudioScope.module.css";

/**
 * Marks the studio content with the artist's language. It reads request data,
 * so it must be rendered inside a Suspense boundary.
 */
export async function StudioScope({ children }: { children: ReactNode }) {
  const locale = await getStudioLocale();
  return (
    <div lang={locale} className={styles.root}>
      {children}
    </div>
  );
}
