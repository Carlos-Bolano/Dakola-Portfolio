import { describe, expect, it } from "vitest";
import {
  buildActivity,
  recentWork,
  titleOf,
  type DashboardArtwork,
  type DashboardCollection,
} from "./dashboard";

const complete = { title: "T", description: "d", story: "s" };

function artwork(
  id: string,
  overrides: Partial<DashboardArtwork> = {},
): DashboardArtwork {
  return {
    id,
    status: "published",
    room: "sage",
    createdAt: "2026-11-01T10:00:00Z",
    publishedAt: "2026-11-01T10:00:00Z",
    thumbnailPath: null,
    translations: { en: complete, es: complete },
    ...overrides,
  };
}

const NOW = new Date("2026-12-03T12:00:00Z");

describe("titleOf", () => {
  it("uses the studio language, then the other, then null", () => {
    const a = artwork("a", {
      translations: {
        en: { ...complete, title: "Frog" },
        es: { ...complete, title: "Rana" },
      },
    });
    expect(titleOf(a, "es")).toBe("Rana");
    expect(titleOf(a, "en")).toBe("Frog");
    const onlyEnglish = artwork("b", {
      translations: { en: { ...complete, title: "Frog" } },
    });
    expect(titleOf(onlyEnglish, "es")).toBe("Frog");
    expect(
      titleOf(
        artwork("c", { translations: { en: { ...complete, title: " " } } }),
        "en",
      ),
    ).toBeNull();
  });
});

describe("recentWork", () => {
  it("is the newest artworks first, drafts included, up to the limit", () => {
    const list = [
      artwork("old", { createdAt: "2026-01-01T00:00:00Z" }),
      artwork("draft", { status: "draft", createdAt: "2026-11-30T00:00:00Z" }),
      artwork("mid", { createdAt: "2026-06-01T00:00:00Z" }),
      artwork("new", { createdAt: "2026-12-01T00:00:00Z" }),
      artwork("older", { createdAt: "2025-01-01T00:00:00Z" }),
    ];
    expect(recentWork(list, 4).map((a) => a.id)).toEqual([
      "new",
      "draft",
      "mid",
      "old",
    ]);
    expect(list.map((a) => a.id)[0]).toBe("old");
  });
});

describe("buildActivity", () => {
  const titled = (
    id: string,
    title: string,
    overrides: Partial<DashboardArtwork> = {},
  ) =>
    artwork(id, {
      translations: {
        en: { ...complete, title },
        es: { ...complete, title: `${title} (es)` },
      },
      ...overrides,
    });

  const collections: DashboardCollection[] = [
    {
      id: "c1",
      published: true,
      createdAt: "2026-05-01T00:00:00Z",
      names: { en: "Hats" },
    },
    {
      id: "c2",
      published: false,
      createdAt: "2026-11-20T00:00:00Z",
      names: { en: "Sketchbook", es: "Cuaderno" },
    },
    {
      id: "c3",
      published: false,
      createdAt: "2026-09-01T00:00:00Z",
      names: { en: "Old draft" },
    },
  ];

  it("tells the story of the studio: top work, last publish, a missing language, a draft collection", () => {
    const artworks = [
      titled("garden", "The Garden", {
        createdAt: "2026-10-01T00:00:00Z",
        publishedAt: "2026-10-05T00:00:00Z",
      }),
      titled("ghost", "Ghost in Overalls", {
        createdAt: "2026-11-20T00:00:00Z",
        publishedAt: "2026-12-01T12:00:00Z",
      }),
      titled("nap", "Pumpkin Nap", {
        createdAt: "2026-11-25T00:00:00Z",
        publishedAt: "2026-11-25T00:00:00Z",
        translations: {
          en: { ...complete, title: "Pumpkin Nap" },
          es: { title: "Siesta de calabaza", description: "", story: "" },
        },
      }),
    ];
    const items = buildActivity({
      artworks,
      collections,
      totals: [
        { artworkId: "garden", views: 1284, downloads: 342 },
        { artworkId: "ghost", views: 10, downloads: 1 },
      ],
      locale: "en",
      now: NOW,
    });
    expect(items).toEqual([
      { kind: "top", title: "The Garden", views: 1284, downloads: 342 },
      { kind: "published", title: "Ghost in Overalls", daysAgo: 2 },
      { kind: "missingLanguage", title: "Pumpkin Nap", language: "es" },
      { kind: "draftCollection", name: "Sketchbook" },
    ]);
  });

  it("uses the studio language for titles and collection names", () => {
    const items = buildActivity({
      artworks: [titled("a", "Frog", { publishedAt: "2026-12-03T01:00:00Z" })],
      collections,
      totals: [{ artworkId: "a", views: 3, downloads: 0 }],
      locale: "es",
      now: NOW,
    });
    expect(items[0]).toMatchObject({ kind: "top", title: "Frog (es)" });
    expect(items[1]).toEqual({
      kind: "published",
      title: "Frog (es)",
      daysAgo: 0,
    });
    expect(items.at(-1)).toEqual({ kind: "draftCollection", name: "Cuaderno" });
  });

  it("skips what does not apply: no views, nothing published lately, nothing missing, no drafts", () => {
    const items = buildActivity({
      artworks: [
        titled("a", "Frog", { publishedAt: "2026-01-01T00:00:00Z" }),
        titled("b", "Draft", { status: "draft", publishedAt: null }),
      ],
      collections: [
        {
          id: "c1",
          published: true,
          createdAt: "2026-01-01T00:00:00Z",
          names: { en: "Hats" },
        },
      ],
      totals: [{ artworkId: "a", views: 0, downloads: 5 }],
      locale: "en",
      now: NOW,
    });
    expect(items).toEqual([]);
  });

  it("counts a draft artwork missing a language only once it is published", () => {
    const incomplete = titled("d", "Draft", {
      status: "draft",
      publishedAt: null,
      translations: { en: complete },
    });
    expect(
      buildActivity({
        artworks: [incomplete],
        collections: [],
        totals: [],
        locale: "en",
        now: NOW,
      }),
    ).toEqual([]);
  });

  it("names an untitled artwork with a null title for the view to word", () => {
    const items = buildActivity({
      artworks: [
        artwork("x", {
          translations: { en: { title: "", description: "d", story: "s" } },
          publishedAt: "2026-12-02T00:00:00Z",
        }),
      ],
      collections: [],
      totals: [],
      locale: "en",
      now: NOW,
    });
    expect(items).toContainEqual({
      kind: "published",
      title: null,
      daysAgo: 1,
    });
  });

  it("returns at most the limit", () => {
    const items = buildActivity({
      artworks: [
        titled("a", "A", {
          publishedAt: "2026-12-03T00:00:00Z",
          translations: { en: complete },
        }),
      ],
      collections,
      totals: [{ artworkId: "a", views: 1, downloads: 1 }],
      locale: "en",
      now: NOW,
      limit: 2,
    });
    expect(items).toHaveLength(2);
  });
});
