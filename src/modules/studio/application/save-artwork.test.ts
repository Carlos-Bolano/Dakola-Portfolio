import { describe, expect, it } from "vitest";
import type { Room } from "@/shared/design-system/rooms";
import type { Locale } from "@/shared/i18n/locale";
import { emptyArtworkForm, type LocaleFields } from "../domain/artwork-form";
import {
  UniqueConflictError,
  type ArtworkEditorStore,
  type ArtworkFields,
  type ExistingArtwork,
} from "./ports";
import { saveArtwork } from "./save-artwork";

interface Written {
  created: {
    fields: ArtworkFields;
    room: Room;
    sort: number;
    translations: Record<Locale, LocaleFields>;
  }[];
  updated: {
    id: string;
    fields: ArtworkFields;
    translations: Record<Locale, LocaleFields>;
  }[];
  texts: { artworkId: string; count: number }[];
}

function fakeStore(
  options: {
    existing?: Record<string, ExistingArtwork>;
    slugs?: Record<string, string>; // "en:slug" -> artwork id
    plates?: Record<number, string>;
    failCreateWithConflict?: boolean;
  } = {},
) {
  const written: Written = { created: [], updated: [], texts: [] };
  const store: ArtworkEditorStore = {
    findArtwork: async (id) => options.existing?.[id] ?? null,
    nextPlateNo: async () => 27,
    nextSort: async () => 14,
    slugOwner: async (locale, slug) =>
      options.slugs?.[`${locale}:${slug}`] ?? null,
    plateOwner: async (plateNo) => options.plates?.[plateNo] ?? null,
    create: async (input) => {
      if (options.failCreateWithConflict) throw new UniqueConflictError();
      written.created.push(input);
      return "new-id";
    },
    update: async (id, input) => {
      written.updated.push({ id, ...input });
    },
    saveImageTexts: async (artworkId, texts) => {
      written.texts.push({ artworkId, count: texts.length });
    },
  };
  return { store, written };
}

const deps = (store: ArtworkEditorStore) => ({
  store,
  randomSuffix: () => "abc123",
  now: () => new Date("2026-12-02T10:00:00.000Z"),
  roomFor: (plateNo: number): Room => (plateNo % 2 === 0 ? "sage" : "plum"),
});

function form(
  patch: Record<string, unknown> = {},
  en: Partial<LocaleFields> = {},
) {
  const base = emptyArtworkForm();
  return { ...base, ...patch, en: { ...base.en, ...en } };
}

const COMPLETE_EN = {
  title: "Frog",
  description: "A frog.",
  story: "Once.",
  alt: "A green frog",
};

describe("saveArtwork", () => {
  it("creates a draft with the next plate number, sort and a room", async () => {
    const { store, written } = fakeStore();
    const result = await saveArtwork(deps(store), {
      id: null,
      form: form({}, { title: "Frog" }),
      imageTexts: [],
    });
    expect(result).toEqual({
      ok: true,
      id: "new-id",
      created: true,
      status: "draft",
      slugs: { en: "frog", es: "frog" },
    });
    const [created] = written.created;
    expect(created?.fields).toMatchObject({
      plateNo: 27,
      status: "draft",
      publishedAt: null,
    });
    expect(created?.sort).toBe(14);
    expect(created?.room).toBe("plum");
    expect(created?.translations.en.slug).toBe("frog");
    expect(created?.translations.es.slug).toBe("frog");
  });

  it("keeps a typed plate number", async () => {
    const { store, written } = fakeStore();
    await saveArtwork(deps(store), {
      id: null,
      form: form({ plateNo: "40" }, { title: "Frog" }),
      imageTexts: [],
    });
    expect(written.created[0]?.fields.plateNo).toBe(40);
    expect(written.created[0]?.room).toBe("sage");
  });

  it("gives a title-less draft a placeholder slug so it can still be saved", async () => {
    const { store, written } = fakeStore();
    await saveArtwork(deps(store), { id: null, form: form(), imageTexts: [] });
    expect(written.created[0]?.translations.en.slug).toBe("draft-abc123");
    expect(written.created[0]?.translations.es.slug).toBe("draft-abc123");
  });

  it("reports invalid fields without writing", async () => {
    const { store, written } = fakeStore();
    const result = await saveArtwork(deps(store), {
      id: null,
      form: form({ year: "abc" }),
      imageTexts: [],
    });
    expect(result).toEqual({
      ok: false,
      kind: "invalid",
      errors: { year: "invalid" },
    });
    expect(written.created).toEqual([]);
  });

  it("rejects malformed image texts", async () => {
    const { store } = fakeStore();
    const result = await saveArtwork(deps(store), {
      id: null,
      form: form(),
      imageTexts: "nope",
    });
    expect(result).toMatchObject({ ok: false, kind: "invalid" });
  });

  it("refuses to publish an incomplete artwork and lists what is missing", async () => {
    const { store, written } = fakeStore({
      existing: {
        a1: {
          status: "draft",
          publishedAt: null,
          downloadsEnabled: false,
          plateNo: 5,
          hasMainImage: false,
        },
      },
    });
    const result = await saveArtwork(deps(store), {
      id: "a1",
      form: form({ status: "published" }, { title: "Frog" }),
      imageTexts: [],
    });
    expect(result).toEqual({
      ok: false,
      kind: "incomplete",
      missing: ["description", "story", "mainImage", "mainAlt"],
    });
    expect(written.updated).toEqual([]);
  });

  it("publishes a complete artwork and stamps the publish date once", async () => {
    const { store, written } = fakeStore({
      existing: {
        a1: {
          status: "draft",
          publishedAt: null,
          downloadsEnabled: false,
          plateNo: 5,
          hasMainImage: true,
        },
      },
    });
    const result = await saveArtwork(deps(store), {
      id: "a1",
      form: form({ status: "published" }, COMPLETE_EN),
      imageTexts: [],
    });
    expect(result).toEqual({
      ok: true,
      id: "a1",
      created: false,
      status: "published",
      slugs: { en: "frog", es: "frog" },
    });
    expect(written.updated[0]?.fields.publishedAt).toBe(
      "2026-12-02T10:00:00.000Z",
    );
  });

  it("keeps the original publish date when saving again or unpublishing", async () => {
    const { store, written } = fakeStore({
      existing: {
        a1: {
          status: "published",
          publishedAt: "2026-01-01T00:00:00.000Z",
          downloadsEnabled: false,
          plateNo: 5,
          hasMainImage: true,
        },
      },
    });
    await saveArtwork(deps(store), {
      id: "a1",
      form: form({ status: "published" }, COMPLETE_EN),
      imageTexts: [],
    });
    await saveArtwork(deps(store), {
      id: "a1",
      form: form({ status: "draft" }, COMPLETE_EN),
      imageTexts: [],
    });
    expect(written.updated.map((u) => u.fields.publishedAt)).toEqual([
      "2026-01-01T00:00:00.000Z",
      "2026-01-01T00:00:00.000Z",
    ]);
    expect(written.updated[1]?.fields.status).toBe("draft");
  });

  it("reports a slug owned by another artwork, per language", async () => {
    const { store, written } = fakeStore({ slugs: { "en:frog": "other" } });
    const result = await saveArtwork(deps(store), {
      id: null,
      form: form({}, { title: "Frog" }),
      imageTexts: [],
    });
    expect(result).toEqual({
      ok: false,
      kind: "invalid",
      errors: { "en.slug": "taken", "es.slug": undefined },
    });
    expect(written.created).toEqual([]);
  });

  it("lets an artwork keep its own slug", async () => {
    const { store } = fakeStore({
      existing: {
        a1: {
          status: "draft",
          publishedAt: null,
          downloadsEnabled: false,
          plateNo: 5,
          hasMainImage: false,
        },
      },
      slugs: { "en:frog": "a1", "es:frog": "a1" },
    });
    const result = await saveArtwork(deps(store), {
      id: "a1",
      form: form({}, { title: "Frog" }),
      imageTexts: [],
    });
    expect(result.ok).toBe(true);
  });

  it("reports a plate number that another artwork already has", async () => {
    const { store } = fakeStore({ plates: { 14: "other" } });
    const result = await saveArtwork(deps(store), {
      id: null,
      form: form({ plateNo: "14" }, { title: "Frog" }),
      imageTexts: [],
    });
    expect(result).toMatchObject({
      ok: false,
      kind: "invalid",
      errors: { plateNo: "taken" },
    });
  });

  it("turns a race on a unique value into the same calm error", async () => {
    const { store } = fakeStore({ failCreateWithConflict: true });
    const result = await saveArtwork(deps(store), {
      id: null,
      form: form({}, { title: "Frog" }),
      imageTexts: [],
    });
    expect(result).toMatchObject({
      ok: false,
      kind: "invalid",
      errors: { form: "taken" },
    });
  });

  it("is not found for an unknown artwork", async () => {
    const { store } = fakeStore();
    const result = await saveArtwork(deps(store), {
      id: "missing",
      form: form(),
      imageTexts: [],
    });
    expect(result).toEqual({ ok: false, kind: "notFound" });
  });

  it("saves the per-image texts of an existing artwork", async () => {
    const id = "b0000000-0000-4000-8000-000000000002";
    const { store, written } = fakeStore({
      existing: {
        a1: {
          status: "draft",
          publishedAt: null,
          downloadsEnabled: false,
          plateNo: 5,
          hasMainImage: false,
        },
      },
    });
    await saveArtwork(deps(store), {
      id: "a1",
      form: form(),
      imageTexts: [
        {
          id,
          en: { caption: "One", alt: "" },
          es: { caption: "Uno", alt: "" },
        },
      ],
    });
    expect(written.texts).toEqual([{ artworkId: "a1", count: 1 }]);
  });
});
