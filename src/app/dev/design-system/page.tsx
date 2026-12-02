import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ARTWORK_RATIOS,
  ArtworkPlaceholder,
  BASE_THEME,
  Button,
  ButtonLink,
  contrastRatio,
  Eyebrow,
  HandUnderline,
  Hat,
  HAT_LABELS,
  HAT_NAMES,
  InkWash,
  Marginalia,
  PartyHat,
  PlateCaption,
  ROOM_THEME,
  ROOMS,
  Select,
  SignatureMark,
  TextArea,
  TextField,
  TextLink,
  Toggle,
  TornDivider,
} from "@/shared/design-system";
import { colors, spacing } from "@/shared/design-system/tokens";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "DAKOLA design system (dev)",
  robots: { index: false, follow: false },
};

interface Swatch {
  name: string;
  hex: string;
  fg: string;
  note: string;
}

const ROOM_NAMES: Record<(typeof ROOMS)[number], string> = {
  petrol: "Petrol",
  mustard: "Mustard",
  "burnt-orange": "Burnt orange",
  sage: "Sage",
  "dusty-sky": "Dusty sky",
  plum: "Plum",
  "deep-moss": "Deep moss",
};

const swatches: Swatch[] = [
  {
    name: "Cream / parchment",
    hex: BASE_THEME.bg,
    fg: BASE_THEME.fg,
    note: "base",
  },
  { name: "Ink", hex: colors.ink, fg: colors.cream, note: "text" },
  ...ROOMS.map((room) => ({
    name: ROOM_NAMES[room],
    hex: ROOM_THEME[room].bg,
    fg: ROOM_THEME[room].fg,
    note: "room",
  })),
  { name: "Moss", hex: colors.moss, fg: colors.cream, note: "blocks only" },
  { name: "Coral", hex: colors.coral, fg: colors.ink, note: "spark" },
  { name: "Firefly", hex: colors.firefly, fg: colors.ink, note: "spark" },
  {
    name: "Night blue",
    hex: colors.nightBlue,
    fg: colors.cream,
    note: "studio only",
  },
];

const motionSpec: Array<[string, string]> = [
  ["Room color wash", "400ms ease"],
  ["Fade-up on enter", "12–16px · 500–650ms"],
  ["Stagger", "80–120ms"],
  ["Scroll reveal (once)", "scale .97 → 1"],
  ["Plate hover", "scale 1.02 · 400ms + caption"],
  ["Underline draw", "250ms left → right"],
  ["Previous / next", "24px cross-fade · 450ms"],
  ["Sketchbook tilt", "fixed ±1–2°"],
  ["Studio", "150–250ms, no decoration"],
  ["Cursor (desktop)", "dot + blur trail · ✦ over art"],
];

const notes: Array<{ title: string; items: string[] }> = [
  {
    title: "Routing & language",
    items: [
      "App Router with a [locale] segment: /en/… and /es/…; /studio sits outside it and reads its own UI-language preference.",
      "Middleware: saved cookie first, then Accept-Language, then the Studio default. The toggle rewrites the path and updates the cookie.",
      "Localized slugs: /en/artwork/the-frog-who-dressed-up ↔ /es/obra/la-rana-que-se-arreglo, with hreflang alternates.",
      "UI strings in typed dictionaries (en.ts / es.ts) — a missing key fails the build.",
    ],
  },
  {
    title: "Data model (Supabase)",
    items: [
      "artworks: id, plate_no, year, room, ratio, collection_id, category, medium, tools, dimensions, status, show_process, show_inspiration, show_artist_note, downloads_enabled.",
      "artwork_translations: artwork_id, locale, title, slug, description, story, inspiration, artist_note, alt — one row per language.",
      "collections + collection_translations (name, description), with display_order, cover_artwork_id, published.",
      "images (kind: main | process | detail, sort), downloads (kind: phone | desktop | print), events (views, downloads), settings.",
    ],
  },
  {
    title: "Fallback rule",
    items: [
      "Resolve each field per locale; if empty, borrow the other language and return a flag.",
      "When the flag is set, show the discreet note and mark the borrowed text with its real lang attribute for screen readers.",
      "Studio status: a language is ✓ when title, description and story are filled; otherwise “draft”.",
    ],
  },
  {
    title: "Access & files",
    items: [
      "Supabase Auth with email + password, sign-ups disabled, one artist account.",
      "Row-level security: public read only where status = published; all writes need the artist session.",
      "Storage: originals stay in a private bucket. Only web-sized derivatives and the chosen wallpapers / printables are public.",
    ],
  },
  {
    title: "Theming & type",
    items: [
      "Room token → CSS variables on the layout; transition background-color and color 400ms.",
      "Keep a contrast table per room (see section 01) as a typed map so text color is never chosen by hand.",
      "next/font with latin + latin-ext subsets for Fraunces, DM Sans, IBM Plex Mono and Caveat.",
      "Container query units keep type fluid; Spanish runs 20–30% longer, so no fixed-width labels or truncation.",
    ],
  },
  {
    title: "Motion & care",
    items: [
      "View Transitions for the collection → artwork expansion and the page-turn previous / next.",
      "Honor prefers-reduced-motion everywhere; custom cursor only for fine pointers.",
      "Alt text is required to publish in at least one language; decorative hats are aria-hidden.",
      "Count views server-side, de-duplicated per session; no third-party trackers.",
    ],
  },
];

const RATIO_LABELS: Record<(typeof ARTWORK_RATIOS)[number], string> = {
  "3/4": "portrait",
  "1/1": "square",
  "4/3": "landscape",
  "2/3": "tall",
};

function enabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ENABLE_DEV_ROUTES === "true"
  );
}

export default function DesignSystemPage() {
  if (!enabled()) notFound();

  return (
    <div className={styles.sheet}>
      <header className={styles.header}>
        <div>
          <Eyebrow className={styles.headerEyebrow}>
            DAKOLA Design system · EN / ES
          </Eyebrow>
          <h1 className={styles.sheetTitle}>
            The Field Guide to Small Residents
          </h1>
        </div>
      </header>

      <section className={styles.section}>
        <Eyebrow as="h2" className={styles.sectionTitle}>
          01 · Color &amp; room theming
        </Eyebrow>
        <div className={styles.swatches}>
          {swatches.map((s) => (
            <div key={s.name}>
              <div
                className={styles.swatch}
                style={{ background: s.hex, color: s.fg }}
              >
                Aa ñ
                <div className={styles.swatchGrain} />
              </div>
              <p className={styles.swatchName}>{s.name}</p>
              <p className={styles.mono}>
                {s.hex} · {s.note}
              </p>
              <p className={styles.mono}>
                {contrastRatio(s.fg, s.hex).toFixed(2)}:1
              </p>
            </div>
          ))}
        </div>
        <p className={styles.prose}>
          Each artwork and collection stores one room token. The page sets{" "}
          <code className={styles.code}>--room-bg</code> and{" "}
          <code className={styles.code}>--room-fg</code>; background and text
          wash over 400ms. Text is cream on Petrol, Plum and Deep Moss; ink on
          Sage, Sky, Mustard, Cream; deep ink #1E130C on Burnt Orange. Plain
          Moss #6E7A52 is for artwork blocks only — text-bearing rooms use Deep
          Moss. Sparks never carry text.
        </p>
      </section>

      <section className={styles.columns}>
        <div>
          <Eyebrow as="h2" className={styles.sectionTitle}>
            02 · Type scale
          </Eyebrow>
          <p className={styles.display}>Pequeños mundos</p>
          <p className={styles.spec}>
            Display · Fraunces 300 · 40–88 · −0.02em
          </p>
          <p className={styles.title}>¿Hacemos algo juntos?</p>
          <p className={styles.spec}>
            Section title · Fraunces 400 · 30–56 · sentence case, never
            uppercase
          </p>
          <p className={styles.lead}>“It kept looking too sure of itself.”</p>
          <p className={styles.spec}>Quote / lead · Fraunces italic · 22–30</p>
          <p className={styles.body}>
            Body · DM Sans 400 · 17/1.6. Á É Í Ó Ú Ñ Ü ¿ ¡ á é í ó ú ñ ü —
            pingüino, niño, ¿dónde?
          </p>
          <p className={styles.spec}>Body · DM Sans · 15–19</p>
          <Eyebrow>Nº 014 · Colección · Más pequeños mundos →</Eyebrow>
          <p className={styles.spec}>
            Caption · IBM Plex Mono 500 · 11 · +0.14em · uppercase · line-height
            ≥1.5 so Á É Ñ never clip
          </p>
          <Marginalia>este es tímido → · ¡míralo!</Marginalia>
          <p className={styles.specTight}>
            Marginalia &amp; signature only · Caveat 500 · 24–56 · ±3–6° · max 2
            per screen
          </p>
        </div>
        <div>
          <Eyebrow as="h2" className={styles.sectionTitle}>
            03 · Hat motif set
          </Eyebrow>
          <div className={styles.hats}>
            {HAT_NAMES.map((name) => (
              <div key={name} className={styles.hatItem}>
                <Hat name={name} size={64} />
                <p className={styles.hatLabel}>{HAT_LABELS[name]}</p>
              </div>
            ))}
          </div>
          <p className={styles.proseNarrow}>
            Uses: bullet markers · active-nav hat · favicon · loading state ·
            “new” marker · silhouette on placeholders. Wobble comes from a
            turbulence displacement filter. Never placed over real artwork.
          </p>
          <Eyebrow as="h2" className={styles.sectionTitleSpaced}>
            04 · Signature, marginalia, torn edge
          </Eyebrow>
          <SignatureMark />
          <div className={styles.tornDemo}>
            <TornDivider color={colors.sage} />
            <div className={styles.tornBlock} />
          </div>
          <p className={styles.proseTight}>
            Dividers are hand-cut edges (clip-path), never straight rules. Paper
            grain overlay ≈4–5%, multiply.
          </p>
          <InkWash color={colors.ink} />
        </div>
      </section>

      <section className={styles.columns}>
        <div>
          <Eyebrow as="h2" className={styles.sectionTitle}>
            05 · Buttons &amp; links
          </Eyebrow>
          <div className={styles.row}>
            <ButtonLink href="#">Get in touch</ButtonLink>
            <ButtonLink href="#">Enviar mensaje</ButtonLink>
            <ButtonLink href="#" variant="quiet">
              ↓ Fondo para celular
            </ButtonLink>
            <Button variant="quiet" disabled>
              Disabled
            </Button>
          </div>
          <div className={styles.linkRow}>
            <TextLink href="#">Sigue el proceso →</TextLink>
            <TextLink href="#" active hat="party">
              Colecciones
            </TextLink>
          </div>
          <p className={styles.proseNarrow}>
            Buttons size to content with 28px side padding — never fixed widths,
            so the longer Spanish label always fits. Minimum hit area 44px.
          </p>

          <Eyebrow as="h2" className={styles.sectionTitleSpaced}>
            06 · Language toggle
          </Eyebrow>
          <div className={styles.langRow}>
            {(["EN", "ES"] as const).map((active) => (
              <div key={active} className={styles.lang}>
                {(["EN", "ES"] as const).map((code, i) => (
                  <span key={code} className={styles.langItem}>
                    {i === 1 ? "/" : null}
                    <button
                      type="button"
                      aria-pressed={code === active}
                      className={styles.langButton}
                    >
                      {code}
                      <HandUnderline className={styles.langUnderline} />
                    </button>
                  </span>
                ))}
              </div>
            ))}
          </div>
          <p className={styles.proseNarrow}>
            Top nav on desktop; inside the menu and in the footer on mobile. Two
            buttons with aria-pressed; the underline draws in over 250ms.
          </p>
        </div>
        <div>
          <Eyebrow as="h2" className={styles.sectionTitle}>
            07 · Forms · EN/ES tabs · missing translation
          </Eyebrow>
          <div className={styles.studioPanel}>
            <div className={styles.tabs} role="tablist" aria-label="Language">
              <span role="tab" aria-selected="true" className={styles.tabOn}>
                EN ✓
              </span>
              <span role="tab" aria-selected="false" className={styles.tab}>
                ES · draft
              </span>
            </div>
            <TextField
              variant="studio"
              label="Title · EN"
              defaultValue="The Frog Who Dressed Up"
            />
            <TextArea
              variant="studio"
              label="Description · EN"
              rows={3}
              defaultValue="A frog who tried on every hat in the pond."
            />
            <Select variant="studio" label="Room" defaultValue="petrol">
              {ROOMS.map((room) => (
                <option key={room} value={room}>
                  {ROOM_NAMES[room]}
                </option>
              ))}
            </Select>
            <Toggle label="Published" defaultChecked />
            <Toggle label="Show process" />
            <Eyebrow className={styles.status}>EN ✓ · ES draft</Eyebrow>
            <p className={styles.dashed}>
              Studio: “Spanish isn&apos;t finished. Visitors reading in Spanish
              will see the English text with a small note.”
            </p>
          </div>
          <p className={styles.proseSpaced}>
            Public fallback note (shown above the borrowed text, which keeps its
            own <code className={styles.code}>lang</code> attribute):
          </p>
          <p className={styles.fallbackNote}>
            Esta historia aún no está traducida · la dejo en inglés por ahora
          </p>
          <p className={styles.proseSpaced}>
            Public form fields (underline only):
          </p>
          <div className={styles.publicFields}>
            <TextField label="Correo electrónico" type="email" />
            <TextArea label="Mensaje" rows={4} />
          </div>
        </div>
      </section>

      <section className={styles.columnsThree}>
        <div>
          <Eyebrow as="h2" className={styles.sectionTitle}>
            08 · Specimen plate
          </Eyebrow>
          <div className={styles.plate}>
            <ArtworkPlaceholder
              room="mustard"
              ratio="3/4"
              label="Obra · Nº 014 · vertical"
              hat="party"
              interactive
            />
            <PlateCaption
              number="Nº 014"
              year={2025}
              title="La rana que se arregló"
              habitat="Criaturas con sombrero"
            />
          </div>
          <p className={styles.proseNarrow}>
            Placeholder block (room color + grain + hat silhouette + cream paper
            tag) · plate number · common name · habitat. Ratios: 3:4, 1:1, 4:3,
            2:3. Hover: scale 1.02 / 400ms.
          </p>
        </div>
        <div>
          <Eyebrow as="h2" className={styles.sectionTitle}>
            09 · Spacing &amp; shape
          </Eyebrow>
          <div className={styles.spacing}>
            {spacing.map((n) => (
              <div key={n} className={styles.spaceItem}>
                <div
                  className={styles.spaceBar}
                  style={{ width: n < 16 ? 16 : 24, height: n }}
                />
                <span className={styles.spaceLabel}>{n}</span>
              </div>
            ))}
          </div>
          <p className={styles.proseNarrow}>
            No rounded cards, no shadows, no heavy borders. Small elements get
            hand-cut polygon edges. Studio allows 2px radius and 1px hairlines.
          </p>
        </div>
        <div>
          <Eyebrow as="h2" className={styles.sectionTitle}>
            10 · Motion
          </Eyebrow>
          <dl className={styles.motion}>
            {motionSpec.map(([k, v]) => (
              <div key={k} className={styles.motionRow}>
                <dt>{k}</dt>
                <dd className={styles.motionValue}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={styles.section}>
        <Eyebrow as="h2" className={styles.sectionTitle}>
          11 · Artwork placeholders
        </Eyebrow>
        <div className={styles.placeholders}>
          {ARTWORK_RATIOS.map((ratio, i) => (
            <ArtworkPlaceholder
              key={ratio}
              room={ROOMS[i % ROOMS.length] ?? "petrol"}
              ratio={ratio}
              label={`ARTWORK · Nº 01${i + 1} · ${RATIO_LABELS[ratio]}`}
              hat={HAT_NAMES[i % HAT_NAMES.length]}
            />
          ))}
        </div>
      </section>

      <div className={styles.nightEdge} aria-hidden="true">
        <TornDivider color={colors.nightBlue} />
      </div>
      <section className={styles.night}>
        <h2 className={styles.nightTitle}>
          Notes for the build · Next.js + TypeScript + Supabase + i18n
        </h2>
        <div className={styles.notes}>
          {notes.map((n) => (
            <div key={n.title}>
              <Eyebrow as="h3" className={styles.noteTitle}>
                {n.title}
              </Eyebrow>
              <ul className={styles.noteList}>
                {n.items.map((item) => (
                  <li key={item} className={styles.noteItem}>
                    <PartyHat
                      size={14}
                      wobble={false}
                      className={styles.bullet}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
