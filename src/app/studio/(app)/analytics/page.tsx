import { StudioSectionPage } from "@/modules/studio/ui/StudioSectionPage";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default function StudioAnalyticsPage() {
  return <StudioSectionPage section="analytics" />;
}
