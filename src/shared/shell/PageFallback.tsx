import type { RoutePath } from "@/shared/i18n/routes";
import { PageFrame } from "./PageFrame";
import styles from "./PageFallback.module.css";
import { staticHrefs } from "./route-alternates";

/**
 * Quiet placeholder for a page whose content depends on its URL: the real
 * header and footer, and an empty block where the title will land.
 */
export function PageFallback({ route }: { route: RoutePath }) {
  return (
    <PageFrame
      route={route}
      languageHrefs={staticHrefs(route.includes("[") ? "/collections" : route)}
    >
      <div className={styles.placeholder} aria-busy="true" />
    </PageFrame>
  );
}
