import { parseRange } from "@/modules/analytics/domain/range";
import { AnalyticsView } from "@/modules/studio/ui/AnalyticsView";

/** The studio depends on the signed-in artist, so it renders per request. */
export const instant = false;

export default async function StudioAnalyticsPage({
  searchParams,
}: PageProps<"/studio/analytics">) {
  const { range } = await searchParams;
  return <AnalyticsView range={parseRange(range)} />;
}
