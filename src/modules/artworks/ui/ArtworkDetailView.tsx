import Link from "next/link";
import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import type { CollectionRecord } from "@/modules/collections/domain/collection";
import { ArtworkImage } from "@/modules/media/ui/ArtworkImage";
import { ViewBeacon } from "@/modules/analytics/ui/ViewBeacon";
import { Hat, hatForPlate, mateRoom, type Room } from "@/shared/design-system";
import { ratioFromDimensions, type Ratio } from "@/shared/domain/ratio";
import { resolveFields } from "@/shared/i18n/fallback";
import type { Locale } from "@/shared/i18n/locale";
import { FallbackNote } from "@/shared/shell/FallbackNote";
import { FieldText } from "@/shared/shell/FieldText";
import {
  entityHrefs,
  entityLinkHref,
  staticHrefs,
} from "@/shared/shell/route-alternates";
import type { ArtworkDetail, ArtworkRecord } from "../domain/artwork";
import { buildDetailRows } from "../domain/details";
import { resolveImageText } from "../domain/image-text";
import { selectMoreWorlds } from "../domain/more-worlds";
import { visibleDownloads } from "../domain/downloads";
import { formatEyebrow } from "../domain/eyebrow";
import { resolveSections } from "../domain/sections";
import { inspirationItems, storyParagraphs } from "../domain/text-blocks";
import styles from "./ArtworkDetailView.module.css";
import { ArtworkPlate } from "./ArtworkPlate";
import { HeroExpand } from "./HeroExpand";
import { PagerLink } from "./PagerLink";
import { PageTurn } from "./PageTurn";
import {
  blockRoom,
  getPlaceholderLabeler,
  resolveTitleAndAlt,
  slugsOf,
} from "./artwork-ui";

export const FIELDS = [
  "title",
  "description",
  "story",
  "inspiration",
  "artistNote",
  "alt",
  "category",
  "medium",
  "tools",
] as const;

/** Space the hero may take, by ratio (flex-basis in the design). */
const HERO_MAX: Record<Ratio, string> = {
  "3/4": "68vh",
  "1/1": "86vh",
  "4/3": "1200px",
  "2/3": "60vh",
};

/** Width of a detail crop, by ratio (the design varies them on purpose). */
const CROP_WIDTH: Record<Ratio, string> = {
  "1/1": "220px",
  "4/3": "300px",
  "3/4": "180px",
  "2/3": "160px",
};

const PROCESS_ROOMS: readonly Room[] = ["sage", "dusty-sky", "deep-moss"];
const INSPIRATION_HATS = ["party", "bucket", "witch"] as const;
const MORE_WORLDS_COUNT = 3;

export interface ArtworkDetailViewProps {
  locale: Locale;
  detail: ArtworkDetail;
  /** Every published artwork in order (for "More little worlds"). */
  all: readonly ArtworkRecord[];
  collections: readonly CollectionRecord[];
}

export async function ArtworkDetailView({
  locale,
  detail,
  all,
  collections,
}: ArtworkDetailViewProps) {
  const t = await getTranslations("Artwork");
  const labelFor = await getPlaceholderLabeler();
  const { artwork } = detail;
  const resolved = resolveFields(locale, detail.translations, FIELDS);

  const collectionName = (id: string | null) => {
    const record = collections.find((c) => c.collection.id === id);
    return record
      ? resolveFields(locale, record.translations, ["name"]).values.name
      : "";
  };
  const collection = collections.find(
    (c) => c.collection.id === artwork.collectionId,
  );
  const habitat = collectionName(artwork.collectionId);
  const backHref = collection
    ? entityHrefs(
        "/collections/[slug]",
        "/collections",
        slugsOf(collection.translations),
      ).switchHrefs[locale]
    : staticHrefs("/collections")[locale];

  const processImages = detail.images.filter((i) => i.kind === "process");
  const detailImages = detail.images.filter((i) => i.kind === "detail");
  const main = detail.images.find((i) => i.kind === "main") ?? null;
  const downloads = visibleDownloads(
    artwork.downloadsEnabled,
    detail.downloads,
  );
  const detailRows = buildDetailRows(
    {
      year: artwork.year,
      medium: resolved.values.medium,
      tools: resolved.values.tools,
      dimensions: artwork.dimensions,
      collection: habitat,
      category: resolved.values.category,
    },
    {
      medium: resolved.borrowed.medium,
      tools: resolved.borrowed.tools,
      category: resolved.borrowed.category,
    },
  );
  const sections = resolveSections({
    showProcess: artwork.showProcess,
    showInspiration: artwork.showInspiration,
    showArtistNote: artwork.showArtistNote,
    downloadsEnabled: artwork.downloadsEnabled,
    story: resolved.values.story,
    inspiration: resolved.values.inspiration,
    artistNote: resolved.values.artistNote,
    processImageCount: processImages.length,
    detailImageCount: detailImages.length,
    detailRowCount: detailRows.length,
    downloadCount: downloads.length,
  });

  const mate = mateRoom(artwork.room);
  const eyebrow = formatEyebrow({
    plateNo: artwork.plateNo,
    year: artwork.year,
    category: resolved.values.category,
  });
  const note = ["title", "description", "story"].some((f) =>
    (resolved.borrowedFields as readonly string[]).includes(f),
  ) ? (
    <FallbackNote />
  ) : null;
  const more = selectMoreWorlds(all, artwork.id, MORE_WORLDS_COUNT);

  const pagerLink = (
    record: ArtworkRecord | null,
    direction: "prev" | "next",
  ) => {
    if (!record) return <span />;
    const href = entityLinkHref(
      locale,
      "/artwork/[slug]",
      slugsOf(record.translations),
    );
    if (!href) return <span />;
    const { title } = resolveTitleAndAlt(locale, record.translations);
    const thumb = (
      <span className={styles.pagerThumb}>
        <ArtworkImage
          image={record.images.find((i) => i.kind === "main") ?? null}
          alt=""
          ratio="3/4"
          room={mateRoom(record.artwork.room)}
          sizes="72px"
        />
      </span>
    );
    const text = (
      <span className={styles.pagerText}>
        <span className={styles.label}>
          {direction === "prev" ? t("previous") : t("next")}
        </span>
        <span className={styles.pagerTitle}>{title}</span>
      </span>
    );
    return (
      <PagerLink
        href={href}
        direction={direction}
        className={direction === "prev" ? styles.prev : styles.next}
      >
        {direction === "prev" ? (
          <>
            {thumb}
            {text}
          </>
        ) : (
          <>
            {text}
            {thumb}
          </>
        )}
      </PagerLink>
    );
  };

  return (
    <article className={styles.article}>
      <ViewBeacon artworkId={artwork.id} />
      <PageTurn />
      <header className={styles.header}>
        <Link href={backHref} className={styles.back}>
          {collection ? t("backToCollection") : t("backToCollections")}
        </Link>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <FieldText
          resolved={resolved}
          field="title"
          as="h1"
          className={styles.title}
        />
      </header>

      <div className={styles.hero}>
        <span aria-hidden="true" className={styles.stamp}>
          Dakola
        </span>
        <HeroExpand artworkId={artwork.id} />
        <ArtworkImage
          className={styles.art}
          style={{ "--art-max": HERO_MAX[artwork.ratio] } as CSSProperties}
          image={main}
          alt={resolved.values.alt || resolved.values.title}
          altLang={
            resolved.values.alt
              ? resolved.borrowed.alt
              : resolved.borrowed.title
          }
          ratio={artwork.ratio}
          room={mate}
          placeholderLabel={labelFor(artwork.plateNo, artwork.ratio)}
          hat={hatForPlate(artwork.plateNo)}
          variant="hero"
          sizes="(max-width: 900px) 95vw, 70vh"
          priority
        />
      </div>

      <div className={styles.body}>
        <FieldText
          resolved={resolved}
          field="description"
          className={styles.intro}
        />
        {!sections.story ? note : null}

        {sections.story ? (
          <section aria-labelledby="h-story" className={styles.row}>
            <h2 id="h-story" className={styles.label}>
              {t("story")}
            </h2>
            <div className={styles.story}>
              {note}
              {storyParagraphs(resolved.values.story).map((paragraph, i) => (
                <p key={i} lang={resolved.borrowed.story}>
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ) : null}

        {sections.inspiration ? (
          <section aria-labelledby="h-from" className={styles.row}>
            <h2 id="h-from" className={styles.label}>
              {t("inspiration")}
            </h2>
            <div className={styles.wide}>
              <p className={styles.lead}>{t("inspirationLead")}</p>
              <ul
                className={styles.things}
                lang={resolved.borrowed.inspiration}
              >
                {inspirationItems(resolved.values.inspiration).map(
                  (item, i) => (
                    <li key={i}>
                      <Hat
                        name={INSPIRATION_HATS[i % INSPIRATION_HATS.length]!}
                        size={18}
                        className={styles.thingHat}
                      />
                      <span>{item}</span>
                    </li>
                  ),
                )}
              </ul>
            </div>
          </section>
        ) : null}

        {sections.process ? (
          <section aria-labelledby="h-making">
            <h2
              id="h-making"
              className={`${styles.label} ${styles.labelBlock}`}
            >
              {t("process")}
            </h2>
            <ol className={styles.making}>
              {processImages.map((image, i) => {
                const text = resolveImageText(locale, image);
                const isFinal = i === processImages.length - 1;
                return (
                  <li key={image.id}>
                    <ArtworkImage
                      image={image}
                      alt={text.alt}
                      altLang={text.altLang}
                      ratio={
                        ratioFromDimensions(image.width, image.height) ?? "3/4"
                      }
                      room={
                        isFinal
                          ? mate
                          : (PROCESS_ROOMS[i % PROCESS_ROOMS.length] ?? mate)
                      }
                      sizes="(max-width: 760px) 46vw, 25vw"
                    />
                    <p className={`${styles.label} ${styles.caption}`}>
                      {String(i + 1).padStart(2, "0")}
                      {text.caption ? ` · ${text.caption}` : ""}
                    </p>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}

        {sections.lookCloser ? (
          <section aria-labelledby="h-closer" className={styles.closer}>
            <h2
              id="h-closer"
              className={`${styles.label} ${styles.labelBlock}`}
            >
              {t("lookCloser")}
            </h2>
            <div className={styles.crops}>
              {detailImages.map((image) => {
                const text = resolveImageText(locale, image);
                const ratio =
                  ratioFromDimensions(image.width, image.height) ?? "1/1";
                return (
                  <figure
                    key={image.id}
                    className={styles.crop}
                    style={{ flexBasis: CROP_WIDTH[ratio] }}
                  >
                    <ArtworkImage
                      image={image}
                      alt={text.alt}
                      altLang={text.altLang}
                      ratio={ratio}
                      room={mate}
                      sizes="(max-width: 760px) 50vw, 300px"
                    />
                    {text.caption ? (
                      <figcaption
                        className={`${styles.label} ${styles.caption}`}
                      >
                        {text.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                );
              })}
              <p aria-hidden="true" className={styles.cropNote}>
                {t("lookCloserNote")}
              </p>
            </div>
          </section>
        ) : null}

        {sections.artistNote ? (
          <section aria-labelledby="h-note" className={styles.row}>
            <h2 id="h-note" className={styles.label}>
              {t("artistNote")}
            </h2>
            <p className={styles.noteText} lang={resolved.borrowed.artistNote}>
              {t("artistNoteQuote", { text: resolved.values.artistNote })}
            </p>
          </section>
        ) : null}

        {sections.details ? (
          <section aria-labelledby="h-det" className={styles.row}>
            <h2 id="h-det" className={styles.label}>
              {t("details")}
            </h2>
            <dl className={styles.details}>
              {detailRows.map((row) => (
                <div key={row.key}>
                  <dt className={styles.detailKey}>{t(`detail.${row.key}`)}</dt>
                  <dd lang={row.lang}>{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        {sections.downloads ? (
          <section aria-labelledby="h-dl" className={styles.row}>
            <h2 id="h-dl" className={styles.label}>
              {t("downloads")}
            </h2>
            {/* The endpoint logs the download, then redirects to the public file. */}
            <div className={`${styles.wide} ${styles.downloads}`}>
              {downloads.map((download) => (
                <a
                  key={download.kind}
                  className={styles.download}
                  href={`/api/downloads/${artwork.id}/${download.kind}`}
                  rel="noopener"
                >
                  {t(`download.${download.kind}`)}
                </a>
              ))}
            </div>
          </section>
        ) : null}

        {more.length > 0 ? (
          <section aria-labelledby="h-more">
            <h2 id="h-more" className={styles.moreTitle}>
              {t("moreWorlds")}
            </h2>
            <div className={styles.more}>
              {more.map((record) => (
                <ArtworkPlate
                  key={record.artwork.id}
                  locale={locale}
                  record={record}
                  habitat={collectionName(record.artwork.collectionId)}
                  imageRoom={blockRoom(record.artwork.room, artwork.room)}
                  caption="show"
                  sizes="(max-width: 760px) 46vw, 25vw"
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {detail.previous || detail.next ? (
        <nav aria-label={t("pager")} className={styles.pager}>
          {pagerLink(detail.previous, "prev")}
          {pagerLink(detail.next, "next")}
        </nav>
      ) : null}
    </article>
  );
}
