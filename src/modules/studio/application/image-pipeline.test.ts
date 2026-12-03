import { describe, expect, it } from "vitest";
import type {
  DownloadKind,
  ImageKind,
} from "@/modules/artworks/domain/artwork";
import { originalPath } from "../domain/media-pipeline";
import {
  ensureDownloads,
  finalizeImageUpload,
  removeImage,
  reorderImages,
  requestImageUpload,
} from "./image-pipeline";
import type {
  DownloadRecord,
  ImageProcessor,
  ImageRecord,
  ImageStore,
  MediaStore,
  OriginalStore,
  UploadSigner,
} from "./ports";

const ARTWORK = "a0000000-0000-4000-8000-000000000001";
const IMAGE = "b0000000-0000-4000-8000-000000000002";
const OLD_MAIN = "b0000000-0000-4000-8000-000000000003";

function setup(
  options: {
    downloadsEnabled?: boolean;
    images?: ImageRecord[];
    downloads?: DownloadRecord[];
    originals?: Record<string, Uint8Array>;
    unreadable?: boolean;
    artworkExists?: boolean;
    signs?: boolean;
  } = {},
) {
  const state = {
    images: [...(options.images ?? [])],
    downloads: [...(options.downloads ?? [])],
    originals: new Map(Object.entries(options.originals ?? {})),
    media: new Map<string, string>(),
    removedMedia: [] as string[],
    ratio: null as string | null,
    sorts: [] as { id: string; sort: number }[],
    inserted: [] as {
      id: string;
      kind: ImageKind;
      sort: number;
      width: number;
      height: number;
      variants: Record<string, string>;
    }[],
  };
  const images: ImageStore = {
    artworkExists: async () => options.artworkExists ?? true,
    downloadsEnabled: async () => options.downloadsEnabled ?? false,
    listImages: async () => [...state.images],
    insertImage: async (row) => {
      state.inserted.push({
        id: row.id,
        kind: row.kind,
        sort: row.sort,
        width: row.width,
        height: row.height,
        variants: row.variants,
      });
      state.images.push({
        id: row.id,
        kind: row.kind,
        sort: row.sort,
        originalPath: row.originalPath,
        variants: row.variants,
      });
    },
    deleteImage: async (id) => {
      const before = state.images.length;
      state.images = state.images.filter((i) => i.id !== id);
      return state.images.length < before;
    },
    setSort: async (updates) => {
      state.sorts.push(...updates);
    },
    setRatio: async (_id, ratio) => {
      state.ratio = ratio;
    },
    listDownloads: async () => [...state.downloads],
    upsertDownloads: async (_id, rows) => {
      state.downloads = [...rows];
    },
    deleteDownloads: async () => {
      state.downloads = [];
    },
  };
  const originals: OriginalStore = {
    download: async (path) => state.originals.get(path) ?? null,
    remove: async (paths) => {
      for (const p of paths) state.originals.delete(p);
    },
  };
  const media: MediaStore = {
    upload: async (path, _bytes, contentType) => {
      state.media.set(path, contentType);
    },
    remove: async (paths) => {
      for (const p of paths) {
        state.media.delete(p);
        state.removedMedia.push(p);
      }
    },
  };
  const processor: ImageProcessor = {
    inspect: async () =>
      options.unreadable ? null : { width: 3000, height: 4000 },
    webp: async (_bytes, width) => new Uint8Array([width % 256]),
    wallpaper: async () => new Uint8Array([1]),
  };
  const signer: UploadSigner = {
    sign: async () => (options.signs === false ? null : { token: "tok" }),
  };
  return { state, images, originals, media, processor, signer };
}

describe("requestImageUpload", () => {
  it("returns a private path and a signed token for a valid file", async () => {
    const s = setup();
    const result = await requestImageUpload(
      { images: s.images, signer: s.signer, newId: () => IMAGE },
      { artworkId: ARTWORK, contentType: "image/png", size: 1000 },
    );
    expect(result).toEqual({
      ok: true,
      imageId: IMAGE,
      path: originalPath(ARTWORK, IMAGE, "png"),
      token: "tok",
    });
  });

  it("refuses a bad file before signing anything", async () => {
    const s = setup();
    const deps = { images: s.images, signer: s.signer, newId: () => IMAGE };
    expect(
      await requestImageUpload(deps, {
        artworkId: ARTWORK,
        contentType: "image/gif",
        size: 10,
      }),
    ).toEqual({ ok: false, reason: "type" });
    expect(
      await requestImageUpload(deps, {
        artworkId: ARTWORK,
        contentType: "image/png",
        size: 31 * 1024 * 1024,
      }),
    ).toEqual({ ok: false, reason: "size" });
  });

  it("needs an existing artwork and a signer that works", async () => {
    const missing = setup({ artworkExists: false });
    expect(
      await requestImageUpload(
        { images: missing.images, signer: missing.signer, newId: () => IMAGE },
        { artworkId: ARTWORK, contentType: "image/png", size: 10 },
      ),
    ).toEqual({ ok: false, reason: "notFound" });
    const broken = setup({ signs: false });
    expect(
      await requestImageUpload(
        { images: broken.images, signer: broken.signer, newId: () => IMAGE },
        { artworkId: ARTWORK, contentType: "image/png", size: 10 },
      ),
    ).toEqual({ ok: false, reason: "failed" });
  });
});

describe("finalizeImageUpload", () => {
  const path = originalPath(ARTWORK, IMAGE, "png");
  const bytes = new Uint8Array([1, 2, 3]);

  it("makes the webp variants, stores the row and keeps the original private", async () => {
    const s = setup({ originals: { [path]: bytes } });
    const result = await finalizeImageUpload(s, {
      artworkId: ARTWORK,
      kind: "main",
      path,
    });
    expect(result).toEqual({ ok: true, imageId: IMAGE });
    expect([...s.state.media.keys()]).toEqual([
      `artworks/${ARTWORK}/${IMAGE}/480.webp`,
      `artworks/${ARTWORK}/${IMAGE}/960.webp`,
      `artworks/${ARTWORK}/${IMAGE}/1600.webp`,
      `artworks/${ARTWORK}/${IMAGE}/2400.webp`,
    ]);
    expect([...s.state.media.values()].every((t) => t === "image/webp")).toBe(
      true,
    );
    expect(s.state.inserted[0]).toMatchObject({
      id: IMAGE,
      kind: "main",
      width: 2400,
      height: 3200,
    });
    expect(Object.keys(s.state.inserted[0]?.variants ?? {})).toEqual([
      "480",
      "960",
      "1600",
      "2400",
    ]);
    expect(s.state.ratio).toBe("3/4");
    expect(s.state.originals.has(path)).toBe(true);
    // No public path points at the originals bucket.
    for (const key of s.state.media.keys())
      expect(key).not.toContain("original");
  });

  it("appends process images after the existing ones", async () => {
    const s = setup({
      originals: { [path]: bytes },
      images: [
        { id: "x", kind: "process", sort: 0, originalPath: null, variants: {} },
        { id: "y", kind: "process", sort: 1, originalPath: null, variants: {} },
        { id: "z", kind: "detail", sort: 7, originalPath: null, variants: {} },
      ],
    });
    await finalizeImageUpload(s, { artworkId: ARTWORK, kind: "process", path });
    expect(s.state.inserted[0]?.sort).toBe(2);
    expect(s.state.ratio).toBeNull();
  });

  it("replaces the previous main image and its files", async () => {
    const oldOriginal = originalPath(ARTWORK, OLD_MAIN, "jpg");
    const s = setup({
      originals: { [path]: bytes, [oldOriginal]: bytes },
      images: [
        {
          id: OLD_MAIN,
          kind: "main",
          sort: 0,
          originalPath: oldOriginal,
          variants: { "480": "old/480.webp" },
        },
      ],
    });
    await finalizeImageUpload(s, { artworkId: ARTWORK, kind: "main", path });
    expect(s.state.images.map((i) => i.id)).toEqual([IMAGE]);
    expect(s.state.removedMedia).toEqual(["old/480.webp"]);
    expect(s.state.originals.has(oldOriginal)).toBe(false);
    expect(s.state.originals.has(path)).toBe(true);
  });

  it("makes the wallpapers from the new main image when downloads are on", async () => {
    const s = setup({
      downloadsEnabled: true,
      originals: { [path]: bytes },
      downloads: [{ kind: "phone", path: "stale/phone.jpg" }],
    });
    await finalizeImageUpload(s, { artworkId: ARTWORK, kind: "main", path });
    expect(s.state.downloads.map((d) => d.kind)).toEqual([
      "phone",
      "desktop",
      "print",
    ]);
    expect(s.state.removedMedia).toContain("stale/phone.jpg");
    expect(s.state.media.get(`artworks/${ARTWORK}/downloads/print.jpg`)).toBe(
      "image/jpeg",
    );
  });

  it("does not make wallpapers for a process image or when downloads are off", async () => {
    const off = setup({ originals: { [path]: bytes } });
    await finalizeImageUpload(off, { artworkId: ARTWORK, kind: "main", path });
    expect(off.state.downloads).toEqual([]);
    const process = setup({
      downloadsEnabled: true,
      originals: { [path]: bytes },
    });
    await finalizeImageUpload(process, {
      artworkId: ARTWORK,
      kind: "process",
      path,
    });
    expect(process.state.downloads).toEqual([]);
  });

  it("rejects a path that is not this artwork's original", async () => {
    const other = originalPath(
      "a0000000-0000-4000-8000-0000000000ff",
      IMAGE,
      "png",
    );
    const s = setup({ originals: { [other]: bytes } });
    expect(
      await finalizeImageUpload(s, {
        artworkId: ARTWORK,
        kind: "main",
        path: other,
      }),
    ).toEqual({ ok: false, reason: "invalidPath" });
    expect(
      await finalizeImageUpload(s, {
        artworkId: ARTWORK,
        kind: "main",
        path: "../../etc/passwd",
      }),
    ).toEqual({ ok: false, reason: "invalidPath" });
  });

  it("reports a missing upload and cleans up an unreadable one", async () => {
    const missing = setup();
    expect(
      await finalizeImageUpload(missing, {
        artworkId: ARTWORK,
        kind: "main",
        path,
      }),
    ).toEqual({ ok: false, reason: "missing" });

    const unreadable = setup({
      unreadable: true,
      originals: { [path]: bytes },
    });
    expect(
      await finalizeImageUpload(unreadable, {
        artworkId: ARTWORK,
        kind: "main",
        path,
      }),
    ).toEqual({ ok: false, reason: "unreadable" });
    expect(unreadable.state.originals.has(path)).toBe(false);
    expect(unreadable.state.inserted).toEqual([]);
  });
});

describe("removeImage", () => {
  it("deletes the row, its variants and its original", async () => {
    const original = originalPath(ARTWORK, IMAGE, "png");
    const s = setup({
      originals: { [original]: new Uint8Array([1]) },
      images: [
        {
          id: IMAGE,
          kind: "process",
          sort: 0,
          originalPath: original,
          variants: { "480": "p/480.webp", "960": "p/960.webp" },
        },
      ],
    });
    expect(
      await removeImage(s, { artworkId: ARTWORK, imageId: IMAGE }),
    ).toEqual({ ok: true });
    expect(s.state.images).toEqual([]);
    expect(s.state.removedMedia).toEqual(["p/480.webp", "p/960.webp"]);
    expect(s.state.originals.size).toBe(0);
  });

  it("also clears the wallpapers when the main image goes", async () => {
    const s = setup({
      images: [
        { id: IMAGE, kind: "main", sort: 0, originalPath: null, variants: {} },
      ],
      downloads: [{ kind: "phone", path: "d/phone.jpg" }],
    });
    await removeImage(s, { artworkId: ARTWORK, imageId: IMAGE });
    expect(s.state.downloads).toEqual([]);
    expect(s.state.removedMedia).toEqual(["d/phone.jpg"]);
  });

  it("is not found for an image of another artwork", async () => {
    const s = setup();
    expect(
      await removeImage(s, { artworkId: ARTWORK, imageId: IMAGE }),
    ).toEqual({ ok: false, reason: "notFound" });
  });
});

describe("reorderImages", () => {
  const rows = (ids: string[], kind: ImageKind = "process"): ImageRecord[] =>
    ids.map((id, sort) => ({
      id,
      kind,
      sort,
      originalPath: null,
      variants: {},
    }));

  it("writes the new positions of one kind", async () => {
    const s = setup({
      images: [...rows(["a", "b", "c"]), ...rows(["m"], "main")],
    });
    const result = await reorderImages(s, {
      artworkId: ARTWORK,
      kind: "process",
      ids: ["c", "a", "b"],
    });
    expect(result).toEqual({ ok: true });
    expect(s.state.sorts).toEqual([
      { id: "c", sort: 0 },
      { id: "a", sort: 1 },
      { id: "b", sort: 2 },
    ]);
  });

  it("refuses a list that is not exactly the current images", async () => {
    const s = setup({ images: rows(["a", "b"]) });
    for (const ids of [["a"], ["a", "b", "c"], ["a", "a"], ["a", "z"]]) {
      expect(
        await reorderImages(s, { artworkId: ARTWORK, kind: "process", ids }),
      ).toEqual({ ok: false, reason: "invalid" });
    }
    expect(s.state.sorts).toEqual([]);
  });
});

describe("ensureDownloads", () => {
  const original = originalPath(ARTWORK, IMAGE, "png");
  const main: ImageRecord = {
    id: IMAGE,
    kind: "main",
    sort: 0,
    originalPath: original,
    variants: {},
  };
  const kinds = (rows: DownloadRecord[]): DownloadKind[] =>
    rows.map((r) => r.kind);

  it("makes the three files from the main original when enabled and missing", async () => {
    const s = setup({
      downloadsEnabled: true,
      images: [main],
      originals: { [original]: new Uint8Array([1]) },
    });
    expect(await ensureDownloads(s, ARTWORK)).toEqual({ ok: true, made: true });
    expect(kinds(s.state.downloads)).toEqual(["phone", "desktop", "print"]);
  });

  it("does nothing when disabled, complete, or without a main image", async () => {
    const disabled = setup({ images: [main] });
    expect(await ensureDownloads(disabled, ARTWORK)).toEqual({
      ok: true,
      made: false,
    });
    const complete = setup({
      downloadsEnabled: true,
      images: [main],
      downloads: [
        { kind: "phone", path: "a" },
        { kind: "desktop", path: "b" },
        { kind: "print", path: "c" },
      ],
    });
    expect(await ensureDownloads(complete, ARTWORK)).toEqual({
      ok: true,
      made: false,
    });
    const noMain = setup({ downloadsEnabled: true });
    expect(await ensureDownloads(noMain, ARTWORK)).toEqual({
      ok: true,
      made: false,
    });
  });
});
