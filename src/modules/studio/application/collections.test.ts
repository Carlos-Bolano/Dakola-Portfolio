import { describe, expect, it } from "vitest";
import type { Locale } from "@/shared/i18n/locale";
import { emptyCollectionForm } from "../domain/collection-form";
import type { CollectionDraft } from "../domain/collection-form";
import type { CollectionAdminStore } from "./admin-ports";
import {
  deleteCollection,
  reorderCollections,
  saveCollection,
  setCollectionPublished,
} from "./collections";
import { UniqueConflictError } from "./ports";

const ID = "c0000000-0000-4000-8000-000000000001";
const ART = "a0000000-0000-4000-8000-000000000014";

function fakeStore(
  options: {
    existing?: string[];
    slugs?: Record<string, string>;
    artworks?: Record<string, string[]>;
    englishName?: boolean;
    order?: string[];
    conflict?: boolean;
  } = {},
) {
  const calls = {
    created: [] as { draft: CollectionDraft; displayOrder: number }[],
    updated: [] as { id: string; draft: CollectionDraft }[],
    order: [] as { id: string; sort: number }[][],
    published: [] as { id: string; published: boolean }[],
    removed: [] as string[],
  };
  const store: CollectionAdminStore = {
    exists: async (id) => (options.existing ?? [ID]).includes(id),
    slugOwner: async (locale: Locale, slug) =>
      options.slugs?.[`${locale}:${slug}`] ?? null,
    artworkIdsOf: async (id) => options.artworks?.[id] ?? [],
    hasEnglishName: async () => options.englishName ?? true,
    listIds: async () => options.order ?? ["a", "b", "c"],
    nextDisplayOrder: async () => 6,
    create: async (input) => {
      if (options.conflict) throw new UniqueConflictError();
      calls.created.push(input);
      return "new-id";
    },
    update: async (id, draft) => {
      calls.updated.push({ id, draft });
    },
    setDisplayOrder: async (updates) => {
      calls.order.push([...updates]);
    },
    setPublished: async (id, published) => {
      calls.published.push({ id, published });
    },
    remove: async (id) => {
      calls.removed.push(id);
      return true;
    },
  };
  return { store, calls };
}

function form(patch: Record<string, unknown> = {}) {
  const base = emptyCollectionForm();
  return { ...base, en: { ...base.en, name: "Misty Forest" }, ...patch };
}

describe("saveCollection", () => {
  it("creates a draft collection at the end of the order", async () => {
    const { store, calls } = fakeStore();
    const result = await saveCollection(store, { id: null, form: form() });
    expect(result).toEqual({ ok: true, id: "new-id", created: true });
    expect(calls.created[0]?.displayOrder).toBe(6);
    expect(calls.created[0]?.draft.translations.en.slug).toBe("misty-forest");
  });

  it("updates an existing collection", async () => {
    const { store, calls } = fakeStore();
    const result = await saveCollection(store, { id: ID, form: form() });
    expect(result).toEqual({ ok: true, id: ID, created: false });
    expect(calls.updated).toHaveLength(1);
  });

  it("writes nothing for an invalid form", async () => {
    const { store, calls } = fakeStore();
    const result = await saveCollection(store, {
      id: null,
      form: form({ en: { name: "", slug: "", description: "" } }),
    });
    expect(result).toEqual({
      ok: false,
      kind: "invalid",
      errors: { "en.name": "required" },
    });
    expect(calls.created).toEqual([]);
  });

  it("refuses a slug another collection uses, per language", async () => {
    const { store, calls } = fakeStore({
      slugs: { "en:misty-forest": "someone-else" },
    });
    const result = await saveCollection(store, { id: ID, form: form() });
    expect(result).toEqual({
      ok: false,
      kind: "invalid",
      errors: { "en.slug": "taken" },
    });
    expect(calls.updated).toEqual([]);
  });

  it("allows keeping its own slug", async () => {
    const { store } = fakeStore({ slugs: { "en:misty-forest": ID } });
    const result = await saveCollection(store, { id: ID, form: form() });
    expect(result.ok).toBe(true);
  });

  it("only accepts a cover among the collection's own artworks", async () => {
    const { store, calls } = fakeStore({ artworks: { [ID]: [ART] } });
    const foreign = await saveCollection(store, {
      id: ID,
      form: form({ coverArtworkId: "b0000000-0000-4000-8000-000000000001" }),
    });
    expect(foreign).toEqual({
      ok: false,
      kind: "invalid",
      errors: { coverArtworkId: "invalid" },
    });
    const own = await saveCollection(store, {
      id: ID,
      form: form({ coverArtworkId: ART }),
    });
    expect(own.ok).toBe(true);
    expect(calls.updated[0]?.draft.coverArtworkId).toBe(ART);
  });

  it("cannot give a brand new collection a cover", async () => {
    const { store } = fakeStore();
    const result = await saveCollection(store, {
      id: null,
      form: form({ coverArtworkId: ART }),
    });
    expect(result.ok).toBe(false);
  });

  it("reports an unknown collection", async () => {
    const { store } = fakeStore({ existing: [] });
    expect(await saveCollection(store, { id: ID, form: form() })).toEqual({
      ok: false,
      kind: "notFound",
    });
  });

  it("turns a unique violation from the database into a calm error", async () => {
    const { store } = fakeStore({ conflict: true });
    const result = await saveCollection(store, { id: null, form: form() });
    expect(result).toEqual({
      ok: false,
      kind: "invalid",
      errors: { form: "taken" },
    });
  });
});

describe("reorderCollections", () => {
  it("stores the position of every collection", async () => {
    const { store, calls } = fakeStore();
    const result = await reorderCollections(store, ["c", "a", "b"]);
    expect(result).toEqual({ ok: true });
    expect(calls.order[0]).toEqual([
      { id: "c", sort: 0 },
      { id: "a", sort: 1 },
      { id: "b", sort: 2 },
    ]);
  });

  it("refuses a list that is not exactly the current collections", async () => {
    const { store, calls } = fakeStore();
    expect(await reorderCollections(store, ["a", "b"])).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(await reorderCollections(store, ["a", "b", "x"])).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(calls.order).toEqual([]);
  });
});

describe("setCollectionPublished", () => {
  it("publishes and hides", async () => {
    const { store, calls } = fakeStore();
    expect(
      await setCollectionPublished(store, { id: ID, published: true }),
    ).toEqual({ ok: true });
    await setCollectionPublished(store, { id: ID, published: false });
    expect(calls.published).toEqual([
      { id: ID, published: true },
      { id: ID, published: false },
    ]);
  });

  it("needs an English name to publish, but can always hide", async () => {
    const { store, calls } = fakeStore({ englishName: false });
    expect(
      await setCollectionPublished(store, { id: ID, published: true }),
    ).toEqual({ ok: false, reason: "needsName" });
    expect(
      await setCollectionPublished(store, { id: ID, published: false }),
    ).toEqual({ ok: true });
    expect(calls.published).toEqual([{ id: ID, published: false }]);
  });

  it("reports an unknown collection", async () => {
    const { store } = fakeStore({ existing: [] });
    expect(
      await setCollectionPublished(store, { id: ID, published: true }),
    ).toEqual({ ok: false, reason: "notFound" });
  });
});

describe("deleteCollection", () => {
  it("deletes an empty collection", async () => {
    const { store, calls } = fakeStore();
    expect(await deleteCollection(store, { id: ID })).toEqual({ ok: true });
    expect(calls.removed).toEqual([ID]);
  });

  it("refuses while it still holds artworks and deletes nothing", async () => {
    const { store, calls } = fakeStore({ artworks: { [ID]: [ART, "x"] } });
    expect(await deleteCollection(store, { id: ID })).toEqual({
      ok: false,
      reason: "hasArtworks",
      artworkCount: 2,
    });
    expect(calls.removed).toEqual([]);
  });

  it("reports an unknown collection", async () => {
    const { store } = fakeStore({ existing: [] });
    expect(await deleteCollection(store, { id: ID })).toEqual({
      ok: false,
      reason: "notFound",
    });
  });
});
