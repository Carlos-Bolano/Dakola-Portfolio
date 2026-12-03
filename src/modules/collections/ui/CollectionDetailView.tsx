import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ArtworkRecord } from "@/modules/artworks/domain/artwork";
import { ArtworkPlate } from "@/modules/artworks/ui/ArtworkPlate";
import { blockRoom, slugsOf } from "@/modules/artworks/ui/artwork-ui";
import { ROOM_THEME } from "@/shared/design-system";
import { resolveFields } from "@/shared/i18n/fallback";
import type { Locale } from "@/shared/i18n/locale";
import { FallbackNote } from "@/shared/shell/FallbackNote";
import { FieldText } from "@/shared/shell/FieldText";
import { entityLinkHref, staticHrefs } from "@/shared/shell/route-alternates";
import type { CollectionRecord } from "../domain/collection";
import { nextCollection, pickFeatured } from "../domain/featured";
import styles from "./CollectionDetailView.module.css";

export const FIELDS = ["name", "description"] as const;

export interface CollectionDetailViewProps {
  locale: Locale;
  record: CollectionRecord;
  /** Published collections in display order. */
  collections: readonly CollectionRecord[];
  /** Published artworks of this collection, in order. */
  artworks: readonly ArtworkRecord[];
}

export async function CollectionDetailView({
  locale,
  record,
  collections,
  artworks,
}: CollectionDetailViewProps) {
  const t = await getTranslations("Collection");
  const resolved = resolveFields(locale, record.translations, FIELDS);
  const { collection } = record;
  const { featured, rest } = pickFeatured(artworks, collection.coverArtworkId);
  const next = nextCollection(collections, collection.id);
  const chapter =
    collections.findIndex((c) => c.collection.id === collection.id) + 1;
  const habitat = resolved.values.name;
  const sizes = "(max-width: 760px) 100vw, 30vw";

  const nextHref = next
    ? entityLinkHref(locale, "/collections/[slug]", slugsOf(next.translations))
    : null;
  const nextName = next
    ? resolveFields(locale, next.translations, ["name"]).values.name
    : "";

  return (
    <div>
      <section className={styles.intro}>
        <Link
          href={staticHrefs("/collections")[locale]}
          className={styles.back}
        >
          {t("backToCollections")}
        </Link>
        <p className={styles.eyebrow}>
          {[
            chapter > 0
              ? t("chapter", { number: String(chapter).padStart(2, "0") })
              : null,
            t("residents", { count: record.artworkCount }),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <FieldText
          resolved={resolved}
          field="name"
          as="h1"
          className={styles.title}
        />
        <FieldText
          resolved={resolved}
          field="description"
          className={styles.description}
        />
        {resolved.borrowedFields.length > 0 ? (
          <div className={styles.note}>
            <FallbackNote />
          </div>
        ) : null}
      </section>

      {featured ? (
        <div className={styles.featured}>
          <ArtworkPlate
            locale={locale}
            record={featured}
            habitat={habitat}
            imageRoom={blockRoom(featured.artwork.room, collection.room)}
            caption="show"
            sizes="(max-width: 760px) 100vw, 78vw"
            priority
          />
        </div>
      ) : null}

      {rest.length > 0 ? (
        <ul role="list" className={styles.masonry}>
          {rest.map((item) => (
            <li key={item.artwork.id} className={styles.item}>
              <ArtworkPlate
                locale={locale}
                record={item}
                habitat={habitat}
                imageRoom={blockRoom(item.artwork.room, collection.room)}
                caption="hover"
                sizes={sizes}
              />
            </li>
          ))}
        </ul>
      ) : null}

      {next && nextHref ? (
        <Link
          href={nextHref}
          className={styles.next}
          style={{
            background: ROOM_THEME[next.collection.room].bg,
            color: ROOM_THEME[next.collection.room].fg,
          }}
        >
          <p className={styles.nextLabel}>{t("moreWorlds")}</p>
          <p className={styles.nextName}>{nextName} →</p>
        </Link>
      ) : null}
    </div>
  );
}
