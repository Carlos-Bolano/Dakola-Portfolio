import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ArtworkRecord } from "@/modules/artworks/domain/artwork";
import { blockRoom, slugsOf } from "@/modules/artworks/ui/artwork-ui";
import { ArtworkImage } from "@/modules/media/ui/ArtworkImage";
import {
  ArtworkPlaceholder,
  Hat,
  hatForPlate,
  Marginalia,
  type HatName,
} from "@/shared/design-system";
import { resolveFields } from "@/shared/i18n/fallback";
import type { Locale } from "@/shared/i18n/locale";
import { entityLinkHref, staticHrefs } from "@/shared/shell/route-alternates";
import type { CollectionRecord } from "../domain/collection";
import { pickFeatured } from "../domain/featured";
import { publishedInOrder } from "../domain/published";
import styles from "./CollectionsIndexView.module.css";

export interface CollectionsIndexViewProps {
  locale: Locale;
  collections: readonly CollectionRecord[];
  artworks: readonly ArtworkRecord[];
  /** Number of published sketches; the virtual Sketchbook card shows it. */
  sketchCount: number;
}

/** Design values (is.collections): cover width per chapter, cycling. */
const COVER_WIDTHS = [78, 100, 70, 60, 92, 66] as const;

interface Chapter {
  key: string;
  href: string;
  name: LangText;
  description: LangText;
  count: string;
  hat: HatName;
  cover: ReactNode;
}
type LangText = { text: string; lang?: Locale };

export async function CollectionsIndexView({
  locale,
  collections,
  artworks,
  sketchCount,
}: CollectionsIndexViewProps) {
  const [t, tcol] = await Promise.all([
    getTranslations("Collections"),
    getTranslations("Collection"),
  ]);

  const chapters: Chapter[] = [];
  for (const record of publishedInOrder(collections)) {
    const href = entityLinkHref(
      locale,
      "/collections/[slug]",
      slugsOf(record.translations),
    );
    if (!href) continue;
    const resolved = resolveFields(locale, record.translations, [
      "name",
      "description",
    ]);
    const { featured: cover } = pickFeatured(
      artworks.filter((a) => a.artwork.collectionId === record.collection.id),
      record.collection.coverArtworkId,
    );
    const hat = cover ? hatForPlate(cover.artwork.plateNo) : "party";
    chapters.push({
      key: record.collection.id,
      href,
      name: { text: resolved.values.name, lang: resolved.borrowed.name },
      description: {
        text: resolved.values.description,
        lang: resolved.borrowed.description,
      },
      count: tcol("residents", { count: record.artworkCount }),
      hat,
      cover: cover ? (
        <ArtworkImage
          image={cover.images.find((i) => i.kind === "main") ?? null}
          alt=""
          ratio={cover.artwork.ratio}
          room={blockRoom(cover.artwork.room, null)}
          placeholderLabel={t("coverLabel", { name: resolved.values.name })}
          hat={hat}
          sizes="(max-width: 760px) 100vw, 45vw"
          priority={chapters.length === 0}
          interactive
        />
      ) : (
        <ArtworkPlaceholder
          room={record.collection.room}
          ratio="3/4"
          label={t("coverLabel", { name: resolved.values.name })}
          hat={hat}
          interactive
        />
      ),
    });
  }

  if (sketchCount > 0) {
    const name = t("sketchbookName");
    chapters.push({
      key: "sketchbook",
      href: staticHrefs("/sketchbook")[locale],
      name: { text: name },
      description: { text: t("sketchbookDescription") },
      count: t("pages", { count: sketchCount }),
      hat: "cap",
      cover: (
        <ArtworkPlaceholder
          room="deep-moss"
          ratio="3/4"
          label={t("coverLabel", { name })}
          hat="cap"
          interactive
        />
      ),
    });
  }

  return (
    <div className={styles.page}>
      <p className={styles.eyebrow}>{t("eyebrow")}</p>
      <h1 className={styles.title}>{t("title")}</h1>
      <p className={styles.intro}>{t("intro")}</p>

      <ul role="list" className={styles.list}>
        {chapters.map((chapter, index) => (
          <li key={chapter.key}>
            <Link
              href={chapter.href}
              className={styles.chapter}
              style={
                {
                  "--cover-width": `${COVER_WIDTHS[index % COVER_WIDTHS.length]}%`,
                  "--cover-order": index % 2 ? 2 : 0,
                  "--cover-justify": index % 2 ? "end" : "start",
                } as CSSProperties
              }
            >
              <div className={styles.cover}>{chapter.cover}</div>
              <div className={styles.text}>
                <p className={styles.number}>
                  <Hat name={chapter.hat} size={16} />
                  {tcol("chapter", {
                    number: String(index + 1).padStart(2, "0"),
                  })}
                </p>
                <h2 lang={chapter.name.lang} className={styles.name}>
                  {chapter.name.text}
                </h2>
                <p lang={chapter.description.lang} className={styles.body}>
                  {chapter.description.text}
                </p>
                <p className={styles.count}>{chapter.count} →</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <Marginalia rotate={-3} className={styles.marginalia}>
        {t("marginalia")}
      </Marginalia>
    </div>
  );
}
