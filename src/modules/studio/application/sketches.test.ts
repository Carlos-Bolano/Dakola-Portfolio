import { describe, expect, it } from "vitest";
import type { Room } from "@/shared/design-system/rooms";
import type { Ratio } from "@/shared/domain/ratio";
import type { SketchDraft } from "../domain/sketch-form";
import type { SketchStore } from "./admin-ports";
import type {
  ImageProcessor,
  MediaStore,
  OriginalStore,
  UploadSigner,
} from "./ports";
import {
  finalizeSketchUpload,
  removeSketch,
  reorderSketches,
  requestSketchUpload,
  saveSketch,
} from "./sketches";

const SKETCH = "5e000000-0000-4000-8000-0000000000aa";
const IMAGE = "5e000000-0000-4000-8000-0000000000bb";
const PATH = `sketches/${SKETCH}/${IMAGE}/original.png`;
const TEXTS = {
  en: { caption: "Fern study", alt: "" },
  es: { caption: "", alt: "" },
};

function fakeStore(options: { existing?: string[]; order?: string[] } = {}) {
  const calls = {
    created: [] as Parameters<SketchStore["create"]>[0][],
    updated: [] as { id: string; draft: SketchDraft }[],
    sort: [] as { id: string; sort: number }[][],
    removed: [] as string[],
  };
  const store: SketchStore = {
    exists: async (id) => (options.existing ?? []).includes(id),
    nextSort: async () => 9,
    listIds: async () => options.order ?? ["a", "b"],
    create: async (input) => {
      calls.created.push(input);
    },
    update: async (id, draft) => {
      calls.updated.push({ id, draft });
      return (options.existing ?? []).includes(id);
    },
    setSort: async (updates) => {
      calls.sort.push([...updates]);
    },
    imagesOf: async () => [
      {
        original_path: PATH,
        variants: { "480": `sketches/${SKETCH}/${IMAGE}/480.webp` },
      },
    ],
    remove: async (id) => {
      calls.removed.push(id);
      return true;
    },
  };
  return { store, calls };
}

function files(
  options: {
    original?: Uint8Array | null;
    size?: { width: number; height: number } | null;
  } = {},
) {
  const log = {
    uploaded: [] as string[],
    mediaRemoved: [] as string[],
    originalsRemoved: [] as string[],
  };
  const originals: OriginalStore = {
    download: async () =>
      options.original === undefined ? new Uint8Array([1]) : options.original,
    remove: async (paths) => {
      log.originalsRemoved.push(...paths);
    },
  };
  const media: MediaStore = {
    upload: async (path) => {
      log.uploaded.push(path);
    },
    remove: async (paths) => {
      log.mediaRemoved.push(...paths);
    },
  };
  const processor: ImageProcessor = {
    inspect: async () =>
      options.size === undefined ? { width: 1000, height: 750 } : options.size,
    webp: async () => new Uint8Array([2]),
    wallpaper: async () => new Uint8Array([3]),
  };
  return { originals, media, processor, log };
}

describe("requestSketchUpload", () => {
  const signer: UploadSigner = { sign: async () => ({ token: "t" }) };
  const ids = [SKETCH, IMAGE];
  const deps = (s: UploadSigner = signer) => {
    let n = 0;
    return { signer: s, newId: () => ids[n++] as string };
  };

  it("signs a path under sketches/ and hands back both ids", async () => {
    const result = await requestSketchUpload(deps(), {
      contentType: "image/png",
      size: 1000,
    });
    expect(result).toEqual({
      ok: true,
      sketchId: SKETCH,
      imageId: IMAGE,
      path: PATH,
      token: "t",
    });
  });

  it("refuses a file type, size or empty file", async () => {
    expect(
      await requestSketchUpload(deps(), { contentType: "image/gif", size: 5 }),
    ).toEqual({ ok: false, reason: "type" });
    expect(
      await requestSketchUpload(deps(), {
        contentType: "image/png",
        size: 31 * 1024 * 1024,
      }),
    ).toEqual({ ok: false, reason: "size" });
    expect(
      await requestSketchUpload(deps(), { contentType: "image/png", size: 0 }),
    ).toEqual({ ok: false, reason: "empty" });
  });

  it("reports a failed signing", async () => {
    expect(
      await requestSketchUpload(deps({ sign: async () => null }), {
        contentType: "image/png",
        size: 10,
      }),
    ).toEqual({ ok: false, reason: "failed" });
  });
});

describe("finalizeSketchUpload", () => {
  const roomFor = (n: number): Room => (n === 10 ? "sage" : "plum");

  it("makes the derivatives and creates a published sketch with its image", async () => {
    const { store, calls } = fakeStore();
    const f = files();
    const result = await finalizeSketchUpload(
      { sketches: store, ...f, roomFor },
      { path: PATH, texts: TEXTS },
    );
    expect(result).toEqual({ ok: true, sketchId: SKETCH });
    expect(f.log.uploaded).toEqual([
      `sketches/${SKETCH}/${IMAGE}/480.webp`,
      `sketches/${SKETCH}/${IMAGE}/960.webp`,
    ]);
    const created = calls.created[0];
    expect(created).toMatchObject({
      id: SKETCH,
      ratio: "4/3" satisfies Ratio,
      room: "sage",
      sort: 9,
      published: true,
      image: { id: IMAGE, originalPath: PATH, width: 960, height: 720 },
    });
    // Alt text defaults to the caption of its language.
    expect(created?.texts.en).toEqual({
      caption: "Fern study",
      alt: "Fern study",
    });
  });

  it("refuses a path that is not a sketch original", async () => {
    const { store, calls } = fakeStore();
    const result = await finalizeSketchUpload(
      { sketches: store, ...files(), roomFor },
      { path: `artworks/${SKETCH}/${IMAGE}/original.png`, texts: TEXTS },
    );
    expect(result).toEqual({ ok: false, reason: "invalidPath" });
    expect(calls.created).toEqual([]);
  });

  it("refuses to reuse a sketch id that already exists", async () => {
    const { store } = fakeStore({ existing: [SKETCH] });
    const result = await finalizeSketchUpload(
      { sketches: store, ...files(), roomFor },
      { path: PATH, texts: TEXTS },
    );
    expect(result).toEqual({ ok: false, reason: "invalidPath" });
  });

  it("needs a caption in at least one language, before touching any file", async () => {
    const { store } = fakeStore();
    const f = files();
    const result = await finalizeSketchUpload(
      { sketches: store, ...f, roomFor },
      {
        path: PATH,
        texts: { en: { caption: " ", alt: "" }, es: { caption: "", alt: "" } },
      },
    );
    expect(result).toEqual({
      ok: false,
      reason: "invalid",
      errors: { "en.caption": "required" },
    });
    expect(f.log.uploaded).toEqual([]);
  });

  it("reports a missing upload and an unreadable picture (removing the original)", async () => {
    const { store } = fakeStore();
    expect(
      await finalizeSketchUpload(
        { sketches: store, ...files({ original: null }), roomFor },
        { path: PATH, texts: TEXTS },
      ),
    ).toEqual({ ok: false, reason: "missing" });
    const f = files({ size: null });
    expect(
      await finalizeSketchUpload(
        { sketches: store, ...f, roomFor },
        { path: PATH, texts: TEXTS },
      ),
    ).toEqual({ ok: false, reason: "unreadable" });
    expect(f.log.originalsRemoved).toEqual([PATH]);
  });

  it("cleans up the derivatives when the database write fails", async () => {
    const { store } = fakeStore();
    store.create = async () => {
      throw new Error("boom");
    };
    const f = files();
    const result = await finalizeSketchUpload(
      { sketches: store, ...f, roomFor },
      { path: PATH, texts: TEXTS },
    );
    expect(result).toEqual({ ok: false, reason: "failed" });
    expect(f.log.mediaRemoved).toEqual(f.log.uploaded);
  });
});

describe("saveSketch", () => {
  const form = {
    ratio: "3/4",
    room: "plum",
    tape: true,
    published: false,
    en: { caption: "A", alt: "a" },
    es: { caption: "B", alt: "b" },
  };

  it("validates and updates", async () => {
    const { store, calls } = fakeStore({ existing: [SKETCH] });
    expect(await saveSketch(store, { id: SKETCH, form })).toEqual({ ok: true });
    expect(calls.updated[0]?.draft.tape).toBe(true);
  });

  it("writes nothing for an invalid form or an unknown sketch", async () => {
    const { store, calls } = fakeStore({ existing: [SKETCH] });
    expect(
      await saveSketch(store, { id: SKETCH, form: { ...form, room: "neon" } }),
    ).toEqual({ ok: false, kind: "invalid", errors: { room: "invalid" } });
    expect(await saveSketch(store, { id: "nope", form })).toEqual({
      ok: false,
      kind: "notFound",
    });
    expect(calls.updated.map((u) => u.id)).toEqual(["nope"]);
  });
});

describe("reorderSketches", () => {
  it("stores positions for exactly the current sketches", async () => {
    const { store, calls } = fakeStore();
    expect(await reorderSketches(store, ["b", "a"])).toEqual({ ok: true });
    expect(calls.sort[0]).toEqual([
      { id: "b", sort: 0 },
      { id: "a", sort: 1 },
    ]);
    expect(await reorderSketches(store, ["a"])).toEqual({
      ok: false,
      reason: "invalid",
    });
  });
});

describe("removeSketch", () => {
  it("deletes the row first, then its files in both buckets", async () => {
    const { store, calls } = fakeStore({ existing: [SKETCH] });
    const f = files();
    expect(await removeSketch({ sketches: store, ...f }, SKETCH)).toEqual({
      ok: true,
    });
    expect(calls.removed).toEqual([SKETCH]);
    expect(f.log.originalsRemoved).toEqual([PATH]);
    expect(f.log.mediaRemoved).toEqual([
      `sketches/${SKETCH}/${IMAGE}/480.webp`,
    ]);
  });

  it("reports an unknown sketch", async () => {
    const { store } = fakeStore();
    expect(await removeSketch({ sketches: store, ...files() }, SKETCH)).toEqual(
      { ok: false, reason: "notFound" },
    );
  });
});
