import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import {
  BASE_THEME,
  ROOM_BLOCK_COLOR,
  ROOM_THEME,
  mateRoom,
  type Room,
} from "@/shared/design-system/rooms";
import { buildPublicMediaUrl } from "@/modules/media/domain/public-url";
import { colors } from "@/shared/design-system/tokens";
import { getSupabaseEnv } from "@/shared/supabase/env";
import { chooseOgImagePath } from "./og-source";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";

const FONT_DIR = "node_modules/@fontsource";

function font(pkg: string, file: string) {
  return readFile(join(process.cwd(), FONT_DIR, pkg, "files", file));
}

/** Project fonts (static .woff: Satori reads woff, not woff2), read once. */
let fonts: ReturnType<typeof loadFonts> | undefined;
function loadFonts() {
  return Promise.all([
    font("fraunces", "fraunces-latin-300-normal.woff"),
    font("fraunces", "fraunces-latin-400-italic.woff"),
    font("dm-sans", "dm-sans-latin-500-normal.woff"),
  ]).then(([title, wordmark, meta]) => [
    {
      name: "Fraunces",
      data: title,
      weight: 300 as const,
      style: "normal" as const,
    },
    {
      name: "Fraunces",
      data: wordmark,
      weight: 400 as const,
      style: "italic" as const,
    },
    {
      name: "DM Sans",
      data: meta,
      weight: 500 as const,
      style: "normal" as const,
    },
  ]);
}

const FRAME = { width: 420, height: 520 } as const;

/**
 * The artwork derivative as a JPEG data URI sized for the card frame, or null
 * when there is no derivative or it cannot be fetched (the card then falls
 * back to the branded, image-less design).
 */
export async function loadOgArtwork(
  variants: Readonly<Record<string, string>> | undefined,
): Promise<string | null> {
  const path = chooseOgImagePath(variants);
  if (!path) return null;
  try {
    const response = await fetch(
      buildPublicMediaUrl(getSupabaseEnv().url, path),
    );
    if (!response.ok) return null;
    const jpeg = await sharp(Buffer.from(await response.arrayBuffer()))
      .resize({
        width: FRAME.width * 2,
        height: FRAME.height * 2,
        fit: "inside",
      })
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}

export interface OgCardInput {
  title: string;
  /** Small line above the title (e.g. "Nº 014"), optional. */
  eyebrow?: string;
  /** Page room; omit for the cream base. */
  room?: Room;
  /** Data URI from `loadOgArtwork`; null draws a color block instead. */
  artwork: string | null;
}

/**
 * Branded 1200x630 card: the room color, the artwork on a paper sheet (or a
 * color block when there is no image) and the title. Title and wordmark
 * are Fraunces, the meta line DM Sans (static WOFF from @fontsource).
 */
export async function renderOgCard({
  title,
  eyebrow,
  room,
  artwork,
}: OgCardInput): Promise<ImageResponse> {
  fonts ??= loadFonts();
  const theme = room ? ROOM_THEME[room] : BASE_THEME;
  const block = room ? ROOM_BLOCK_COLOR[mateRoom(room)] : colors.mustard;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        padding: "0 72px",
        background: theme.bg,
        color: theme.fg,
        fontFamily: "DM Sans",
      }}
    >
      <div
        style={{
          display: "flex",
          width: FRAME.width,
          height: FRAME.height,
          alignItems: "center",
          justifyContent: "center",
          background: colors.paper,
          padding: 14,
          transform: "rotate(-2deg)",
          flexShrink: 0,
        }}
      >
        {artwork ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={artwork}
            alt=""
            style={{
              maxWidth: "100%",
              maxHeight: "100%",
              objectFit: "contain",
            }}
          />
        ) : (
          <div style={{ width: "100%", height: "100%", background: block }} />
        )}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginLeft: 72,
          flex: 1,
        }}
      >
        {eyebrow ? (
          <div
            style={{
              display: "flex",
              fontSize: 26,
              fontWeight: 500,
              letterSpacing: 4,
              textTransform: "uppercase",
              marginBottom: 20,
            }}
          >
            {eyebrow}
          </div>
        ) : null}
        <div
          style={{
            display: "flex",
            fontSize: title.length > 40 ? 52 : 68,
            lineHeight: 1.1,
            fontFamily: "Fraunces",
            fontWeight: 300,
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 40,
            fontSize: 34,
            fontFamily: "Fraunces",
            fontStyle: "italic",
            fontWeight: 400,
          }}
        >
          Dakola
        </div>
      </div>
    </div>,
    { ...OG_SIZE, fonts: await fonts },
  );
}
