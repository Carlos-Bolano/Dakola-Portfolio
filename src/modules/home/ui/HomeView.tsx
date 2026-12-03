import type { CSSProperties } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ArtworkRecord } from "@/modules/artworks/domain/artwork";
import { ArtworkPlate } from "@/modules/artworks/ui/ArtworkPlate";
import { blockRoom, slugsOf } from "@/modules/artworks/ui/artwork-ui";
import type { CollectionRecord } from "@/modules/collections/domain/collection";
import { pickFeatured } from "@/modules/collections/domain/featured";
import { publishedInOrder } from "@/modules/collections/domain/published";
import { ArtworkImage } from "@/modules/media/ui/ArtworkImage";
import type { SettingsRecord } from "@/modules/settings/domain/settings";
import { sketchRotation } from "@/modules/sketchbook/domain/rotation";
import type { SketchRecord } from "@/modules/sketchbook/domain/sketch";
import {
  ArtworkPlaceholder,
  ButtonLink,
  Hat,
  hatForPlate,
  Marginalia,
  ROOM_THEME,
  TextLink,
  TornDivider,
  type HatName,
} from "@/shared/design-system";
import { resolveFields } from "@/shared/i18n/fallback";
import type { Locale } from "@/shared/i18n/locale";
import { FieldText } from "@/shared/shell/FieldText";
import { instagramHandle, instagramUrl } from "@/shared/shell/nav";
import { entityLinkHref, staticHrefs } from "@/shared/shell/route-alternates";
import {
  pickFeaturedArtwork,
  pickFeaturedCollections,
  pickSelectedWorlds,
  pickSketchPreview,
} from "../domain/selection";
import styles from "./HomeView.module.css";

export interface HomeViewProps {
  locale: Locale;
  collections: readonly CollectionRecord[];
  artworks: readonly ArtworkRecord[];
  sketches: readonly SketchRecord[];
  settings: SettingsRecord | null;
}

/** Design values (is.home): width and drop of each card of the sketchbook strip. */
const SKETCH_WIDTHS = [240, 200, 280, 220, 210] as const;
const SKETCH_OFFSETS = [0, 40, 8, 56, 16] as const;
const CTA_HATS: readonly HatName[] = ["party", "cap", "witch", "bucket"];
const CTA_KEYS = [
  "ctaEditorial",
  "ctaCharacter",
  "ctaCommissions",
  "ctaCollaborations",
] as const;
const INSTAGRAM_TILES = ["plum", "sage", "burnt-orange", "dusty-sky"] as const;

export async function HomeView({
  locale,
  collections,
  artworks,
  sketches,
  settings,
}: HomeViewProps) {
  const [t, tc, tcol] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Collections"),
    getTranslations("Collection"),
  ]);

  const featured = pickFeaturedArtwork(collections, artworks);
  const featuredCollections = pickFeaturedCollections(collections);
  const selected = pickSelectedWorlds(artworks, featured?.artwork.id ?? null);
  const sketchPreview = pickSketchPreview(sketches);
  const chapters = publishedInOrder(collections);

  const collectionName = (id: string | null) => {
    const record = collections.find((c) => c.collection.id === id);
    return record
      ? resolveFields(locale, record.translations, ["name"]).values.name
      : "";
  };

  const intro = resolveFields(locale, settings?.translations ?? {}, ["intro"]);
  const handle = instagramHandle(settings?.settings.instagram) ?? "@DAKOLA__";
  const instagram = instagramUrl(settings?.settings.instagram);
  const aboutHref = staticHrefs("/about")[locale];
  const contactHref = staticHrefs("/contact")[locale];
  const sketchbookHref = staticHrefs("/sketchbook")[locale];
  const collectionsHref = staticHrefs("/collections")[locale];

  return (
    <div>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <p className={styles.eyebrow}>{t("welcome")}</p>
          <h1 className={styles.heroTitle}>{t("heroTitle")}</h1>
          <p className={styles.heroBody}>{t("heroBody")}</p>
          <Marginalia rotate={-4} className={styles.shy}>
            {t("shy")}
          </Marginalia>
        </div>
        {featured ? (
          <div className={styles.heroArt}>
            <ArtworkPlate
              locale={locale}
              record={featured}
              habitat={collectionName(featured.artwork.collectionId)}
              imageRoom={featured.artwork.room}
              caption="show"
              sizes="(max-width: 760px) 112vw, 56vw"
              priority
            />
          </div>
        ) : null}
      </section>

      <section className={styles.introSection}>
        <div className={styles.introBox}>
          <h2 className={styles.eyebrowTitle}>{t("introEyebrow")}</h2>
          {intro.values.intro ? (
            <FieldText
              resolved={intro}
              field="intro"
              className={styles.introText}
            />
          ) : (
            <p className={styles.introText}>{t("introFallback")}</p>
          )}
        </div>
      </section>

      {featuredCollections.length > 0 ? (
        <section aria-labelledby="h-fc" className={styles.places}>
          <h2 id="h-fc" className={styles.sectionTitleIndented}>
            {t("placesTitle")}
          </h2>
          {/* A horizontal scroller: focusable so the arrow keys scroll it. */}
          <ul
            role="list"
            tabIndex={0}
            aria-label={t("placesLabel")}
            className={styles.swipe}
          >
            {featuredCollections.map((record) => {
              const chapter =
                chapters.findIndex(
                  (c) => c.collection.id === record.collection.id,
                ) + 1;
              return (
                <FeaturedCollectionCard
                  key={record.collection.id}
                  locale={locale}
                  record={record}
                  artworks={artworks}
                  eyebrow={[
                    chapter > 0
                      ? tcol("chapter", {
                          number: String(chapter).padStart(2, "0"),
                        })
                      : null,
                    tcol("residents", { count: record.artworkCount }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  coverLabel={(name) => tc("coverLabel", { name })}
                />
              );
            })}
          </ul>
        </section>
      ) : null}

      {selected.length > 0 ? (
        <section aria-labelledby="h-sel" className={styles.selected}>
          <div className={styles.selectedHead}>
            <h2 id="h-sel" className={styles.sectionTitle}>
              {t("selectedTitle")}
            </h2>
            <TextLink href={collectionsHref}>{t("seeAll")}</TextLink>
          </div>
          <ul role="list" className={styles.masonry}>
            {selected.map((record) => (
              <li key={record.artwork.id} className={styles.masonryItem}>
                <ArtworkPlate
                  locale={locale}
                  record={record}
                  habitat={collectionName(record.artwork.collectionId)}
                  imageRoom={record.artwork.room}
                  caption="show"
                  sizes="(max-width: 760px) 100vw, 30vw"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {sketchPreview.length > 0 ? (
        <section aria-labelledby="h-sk" className={styles.sketchbook}>
          <h2 id="h-sk" className={styles.sectionTitleTight}>
            {t("sketchbookTitle")}
          </h2>
          <p className={styles.sketchbookBody}>{t("sketchbookBody")}</p>
          <ul role="list" className={styles.sketches}>
            {sketchPreview.map((record, index) => {
              const { values } = resolveFields(locale, record.translations, [
                "caption",
              ]);
              const hasImage = Object.keys(record.variants).length > 0;
              return (
                <li
                  key={record.sketch.id}
                  className={styles.sketchItem}
                  data-reveal=""
                  style={
                    {
                      "--w": `${SKETCH_WIDTHS[index % SKETCH_WIDTHS.length]}px`,
                      "--mt": `${SKETCH_OFFSETS[index % SKETCH_OFFSETS.length]}px`,
                      "--rot": `${sketchRotation(record.sketch.id)}deg`,
                    } as CSSProperties
                  }
                >
                  <Link href={sketchbookHref} className={styles.sketchCard}>
                    {record.sketch.tape ? (
                      <span aria-hidden="true" className={styles.tape} />
                    ) : null}
                    <ArtworkImage
                      image={
                        hasImage
                          ? {
                              variants: record.variants,
                              width: null,
                              height: null,
                            }
                          : null
                      }
                      alt=""
                      ratio={record.sketch.ratio}
                      room={record.sketch.room}
                      sizes="280px"
                    />
                    <span className={styles.sketchLabel}>{values.caption}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <TornDivider color={ROOM_THEME.sage.bg} className={styles.tornAbove} />
      <section aria-labelledby="h-meet" className={styles.meet}>
        <div className={styles.portrait}>
          <ArtworkPlaceholder
            room="deep-moss"
            ratio="3/4"
            label={t("portraitLabel")}
          />
        </div>
        <div>
          <p className={styles.eyebrowTight}>{t("meetEyebrow")}</p>
          <h2 id="h-meet" className={styles.meetTitle}>
            {t("meetTitle")}
          </h2>
          <p className={styles.meetBody}>{t("meetBody")}</p>
          <ButtonLink href={aboutHref}>{t("meetCta")}</ButtonLink>
        </div>
      </section>
      <TornDivider
        color={ROOM_THEME.sage.bg}
        flip
        className={styles.tornBelow}
      />

      <section aria-labelledby="h-ig" className={styles.instagram}>
        <div>
          <h2 id="h-ig" className={styles.instagramHandle}>
            {handle}
          </h2>
          {instagram ? (
            <TextLink
              href={instagram}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.instagramLink}
            >
              {t("instagramFollow")}
            </TextLink>
          ) : null}
        </div>
        {/* Static placeholders: the preview needs no Instagram API. */}
        {instagram ? (
          <a
            href={instagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("instagramLabel")}
            className={styles.tiles}
          >
            <InstagramTiles />
          </a>
        ) : (
          <div className={styles.tiles} aria-hidden="true">
            <InstagramTiles />
          </div>
        )}
      </section>

      <TornDivider color={ROOM_THEME.plum.bg} className={styles.tornAbove} />
      <section aria-labelledby="h-cta" className={styles.cta}>
        <h2 id="h-cta" className={styles.ctaTitle}>
          {t("ctaTitle")}
        </h2>
        <ul role="list" className={styles.ctaList}>
          {CTA_KEYS.map((key, index) => (
            <li key={key}>
              <Hat name={CTA_HATS[index] ?? "party"} size={18} />
              {t(key)}
            </li>
          ))}
        </ul>
        <Link href={contactHref} className={styles.ctaButton}>
          {t("ctaButton")}
        </Link>
      </section>
    </div>
  );
}

function InstagramTiles() {
  return (
    <>
      {INSTAGRAM_TILES.map((room) => (
        <ArtworkPlaceholder key={room} room={room} ratio="1/1" />
      ))}
    </>
  );
}

interface FeaturedCollectionCardProps {
  locale: Locale;
  record: CollectionRecord;
  artworks: readonly ArtworkRecord[];
  /** "Chapter 01 · 2 residents". */
  eyebrow: string;
  coverLabel: (name: string) => string;
}

function FeaturedCollectionCard({
  locale,
  record,
  artworks,
  eyebrow,
  coverLabel,
}: FeaturedCollectionCardProps) {
  const href = entityLinkHref(
    locale,
    "/collections/[slug]",
    slugsOf(record.translations),
  );
  if (!href) return null;

  const { collection } = record;
  const resolved = resolveFields(locale, record.translations, [
    "name",
    "description",
  ]);
  const theme = ROOM_THEME[collection.room];
  const { featured: cover } = pickFeatured(
    artworks.filter((a) => a.artwork.collectionId === collection.id),
    collection.coverArtworkId,
  );
  const main = cover?.images.find((i) => i.kind === "main") ?? null;

  return (
    <li className={styles.cardItem}>
      <Link
        href={href}
        className={styles.card}
        style={{ background: theme.bg, color: theme.fg }}
      >
        <div>
          <p className={styles.cardEyebrow}>{eyebrow}</p>
          <h3 lang={resolved.borrowed.name} className={styles.cardTitle}>
            {resolved.values.name}
          </h3>
          <p lang={resolved.borrowed.description} className={styles.cardBody}>
            {resolved.values.description}
          </p>
        </div>
        {cover ? (
          <div className={styles.cover}>
            <ArtworkImage
              image={main}
              alt=""
              ratio={cover.artwork.ratio}
              room={blockRoom(cover.artwork.room, collection.room)}
              placeholderLabel={coverLabel(resolved.values.name)}
              hat={hatForPlate(cover.artwork.plateNo)}
              sizes="(max-width: 760px) 90vw, 500px"
              className={styles.coverImage}
            />
          </div>
        ) : null}
      </Link>
    </li>
  );
}
