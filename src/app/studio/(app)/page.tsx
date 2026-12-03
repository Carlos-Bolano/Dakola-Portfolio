import { DashboardView } from "@/modules/studio/ui/DashboardView";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default function StudioDashboardPage() {
  return <DashboardView />;
}
