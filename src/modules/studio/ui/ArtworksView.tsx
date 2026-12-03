import Link from "next/link";
import { ROOM_BLOCK_COLOR } from "@/shared/design-system/rooms";
import { localizedHref } from "@/shared/i18n/routes";
import { buildPublicMediaUrl } from "@/modules/media/domain/public-url";
import { getSupabaseEnv } from "@/shared/supabase/env";
import { createSupabaseAnalyticsReader } from "@/modules/analytics/infrastructure/supabase-analytics-reader";
import { formatCount } from "../domain/today-label";
import { completenessLabel, toArtworkListRow } from "../domain/artwork-list";
import { listArtworksForStudio } from "../infrastructure/supabase-studio-artwork-repository";
import { fill, getStudioMessages } from "../messages";
import { requireArtist } from "../server/auth";
import { getStudioLocale } from "../server/locale";
import { ArtworkTable, type ArtworkRowView } from "./ArtworkTable";
import styles from "./ArtworksView.module.css";

/** Illustration management: every artwork, drafts included, with delete. */
export async function ArtworksView() {
  const { db } = await requireArtist();
  const locale = await getStudioLocale();
  const t = getStudioMessages(locale);
  const a = t.artworks;
  const { artworks, collectionNames } = await listArtworksForStudio(db);
  const { url } = getSupabaseEnv();
  // The counts are a nicety: if they cannot be read the list still works.
  const totals = await createSupabaseAnalyticsReader(db)
    .artworkTotals(null)
    .then((rows) => new Map(rows.map((row) => [row.artworkId, row])))
    .catch(() => null);

  const rows: ArtworkRowView[] = artworks.map((source) => {
    const row = toArtworkListRow(source, collectionNames, locale);
    const title = row.title ?? a.untitled;
    const values = { title };
    return {
      id: row.id,
      title,
      plate: row.plateLabel,
      collection: row.collection ?? a.noCollection,
      year: row.year === null ? a.noYear : String(row.year),
      published: row.status === "published",
      statusLabel: row.status === "published" ? a.published : a.draft,
      completeness: completenessLabel(row.completeness, a.draftWord),
      block: ROOM_BLOCK_COLOR[row.room],
      thumbnailUrl: row.thumbnailPath
        ? buildPublicMediaUrl(url, row.thumbnailPath)
        : null,
      viewHref: row.view
        ? localizedHref(row.view.locale, "/artwork/[slug]", {
            slug: row.view.slug,
          })
        : null,
      views: totals ? formatCount(totals.get(row.id)?.views ?? 0, locale) : "—",
      downloads: totals
        ? formatCount(totals.get(row.id)?.downloads ?? 0, locale)
        : "—",
      editLabel: fill(a.editLabel, values),
      viewLabel: fill(a.viewLabel, values),
      deleteLabel: fill(a.deleteLabel, values),
      confirmQuestion: fill(a.confirmQuestion, values),
      confirmGroup: fill(a.confirmGroup, values),
      deletedNotice: fill(a.deleted, values),
    };
  });

  return (
    <div>
      <div className={styles.head}>
        <h1 className={styles.title}>{a.title}</h1>
        <Link href="/studio/artworks/new" className={styles.add}>
          {a.add}
        </Link>
      </div>
      <ArtworkTable
        rows={rows}
        labels={{
          listLabel: a.listLabel,
          empty: a.empty,
          columns: a.columns,
          viewsUnit: a.viewsUnit,
          downloadsUnit: a.downloadsUnit,
          edit: a.edit,
          view: a.view,
          delete: a.delete,
          confirmYes: a.confirmYes,
          confirmNo: a.confirmNo,
          deleting: a.deleting,
          deleteFailed: a.deleteFailed,
        }}
      />
    </div>
  );
}
