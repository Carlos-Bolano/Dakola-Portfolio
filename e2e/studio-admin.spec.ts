import {
  expect,
  request,
  test,
  type APIRequestContext,
  type Browser,
  type Page,
} from "@playwright/test";
import sharp from "sharp";
import {
  VISITOR,
  artistStorageState,
  signInThroughForm,
} from "./support/studio-auth";
import {
  cleanupThrowaway,
  createThrowawayArtwork,
} from "./support/studio-admin";
import {
  assignArtworkToCollection,
  backupSettingsRows,
  deleteSettingsRows,
  restoreSettingsRows,
  settingsRowCounts,
  collectionByEnglishName,
  collectionRow,
  collectionTranslations,
  createThrowawayCollection,
  messageState,
  purgeCollection,
  purgeSketch,
  readSettings,
  restoreSettings,
  sketchByEnglishCaption,
  sketchFiles,
  sketchImageRows,
  sketchRow,
} from "./support/studio-content-admin";
import { deleteCreatedMessages, uniqueEmail } from "./support/messages-admin";
import { createClient } from "@supabase/supabase-js";
import { localSupabase } from "./support/local-supabase";

/**
 * Collections, Sketchbook, Messages and Settings in the studio, end to end.
 * These tests create and change what the public site shows, so the file runs in
 * the serial `studio-editor` project, after every other spec (playwright.config.ts).
 */
test.describe.configure({ mode: "serial" });
test.setTimeout(120_000);

const HUMAN_PAUSE_MS = 2300;

function tagOf() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

async function openStudio(browser: Browser, baseURL: string) {
  const context = await browser.newContext({
    baseURL,
    storageState: await artistStorageState(browser, baseURL),
  });
  return { context, page: await context.newPage() };
}

async function ready(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle"); // hydrated: the actions are wired
}

// --- Guards: anonymous and visitor replays ---------------------------------

interface CapturedAction {
  path: string;
  headers: Record<string, string>;
  body: string | null;
}

/** Records every Server Action request the page makes, to replay without a session. */
function captureActions(page: Page): CapturedAction[] {
  const captured: CapturedAction[] = [];
  page.on("request", (req) => {
    const headers = req.headers();
    if (headers["next-action"]) {
      captured.push({
        path: new URL(page.url()).pathname,
        headers,
        body: req.postData(),
      });
    }
  });
  return captured;
}

async function replay(context: APIRequestContext, action: CapturedAction) {
  const response = await context.post(action.path, {
    headers: {
      "next-action": action.headers["next-action"] as string,
      "content-type":
        action.headers["content-type"] ?? "text/plain;charset=UTF-8",
      accept: "text/x-component",
    },
    data: action.body ?? "",
    maxRedirects: 0,
  });
  return {
    status: response.status(),
    body: await response.text(),
    redirect:
      response.headers()["x-action-redirect"] ?? response.headers()["location"],
  };
}

/**
 * Replays a captured action with no session and as a signed-in non-artist. Both
 * must be sent to the login and the body must not carry the studio's data.
 */
async function expectRefused(
  browser: Browser,
  baseURL: string,
  action: CapturedAction | undefined,
  secret: string,
) {
  expect(action, "an action was captured").toBeDefined();
  const anonymous = await request.newContext({ baseURL });
  const visitor = await browser.newContext({ baseURL });
  try {
    const page = await visitor.newPage();
    await signInThroughForm(page, VISITOR);
    await page.waitForLoadState("networkidle");
    for (const context of [anonymous, visitor.request]) {
      const result = await replay(context, action!);
      expect(result.redirect ?? "").toContain("/studio/login");
      expect(result.body).not.toContain(secret);
    }
  } finally {
    await anonymous.dispose();
    await visitor.close();
  }
}

function admin() {
  const { url, serviceRoleKey } = localSupabase();
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function png(width: number, height: number, color: string) {
  return sharp({
    create: { width, height, channels: 3, background: color },
  })
    .png()
    .toBuffer();
}

/** The list button of a collection: its name, then its position and count. */
function pickCollection(page: Page, name: string) {
  return page
    .getByTestId("collection-row")
    .filter({ hasText: name })
    .locator("button[aria-current], button:not([aria-label])")
    .first();
}

// --- Collections ---------------------------------------------------------------

test("collections: create, translate, room, publish, cover, reorder, unpublish, block and delete", async ({
  browser,
  baseURL,
}) => {
  const tag = tagOf();
  const nameEn = `E2E Chapter ${tag}`;
  const nameEs = `E2E Capitulo ${tag}`;
  const slugEn = `e2e-chapter-${tag}`;
  const slugEs = `e2e-capitulo-${tag}`;
  const otherEn = `E2E Second ${tag}`;
  const artwork = await createThrowawayArtwork();
  const ids: string[] = [];
  const { context, page } = await openStudio(browser, baseURL!);
  const actions = captureActions(page);
  try {
    // Created behind the cache's back, before the site shows any collection.
    const otherId = await createThrowawayCollection({
      en: otherEn,
      es: `E2E Segunda ${tag}`,
      slugEn: `e2e-second-${tag}`,
      slugEs: `e2e-segunda-${tag}`,
    });
    ids.push(otherId);

    await ready(page, "/studio/collections");
    await page.getByRole("button", { name: "+ New collection" }).click();
    const editor = page.getByTestId("collection-editor");
    await editor
      .getByLabel("Collection name · EN", { exact: true })
      .fill(nameEn);
    await expect(editor.getByLabel("Slug · EN", { exact: true })).toHaveValue(
      slugEn,
    );
    await editor
      .getByLabel("Description · EN", { exact: true })
      .fill("A chapter made by a test.");
    await editor.getByRole("tab", { name: /^ES/ }).click();
    await editor
      .getByLabel("Collection name · ES", { exact: true })
      .fill(nameEs);
    await expect(editor.getByLabel("Slug · ES", { exact: true })).toHaveValue(
      slugEs,
    );
    await editor.getByRole("radio", { name: "Plum" }).click();
    await editor.getByRole("button", { name: "Save", exact: true }).click();
    await expect(editor.getByText("✓ Saved")).toBeVisible();

    const created = await collectionByEnglishName(nameEn);
    expect(created).not.toBeNull();
    const id = created!.id;
    ids.push(id);
    expect(await collectionTranslations(id)).toEqual([
      {
        locale: "en",
        name: nameEn,
        slug: slugEn,
        description: "A chapter made by a test.",
      },
      { locale: "es", name: nameEs, slug: slugEs, description: "" },
    ]);
    expect((await collectionRow(id))?.room).toBe("plum");
    expect((await collectionRow(id))?.published).toBe(false);

    // Hidden until published.
    await page.goto("/en/collections");
    await expect(
      page.locator("main ul > li > a").filter({ hasText: nameEn }),
    ).toHaveCount(0);

    // Publish from the list, then both languages show it in its room color.
    await ready(page, "/studio/collections");
    await page
      .getByRole("switch", { name: `Published on the site: ${nameEn}` })
      .check();
    await expect
      .poll(async () => (await collectionRow(id))?.published)
      .toBe(true);

    await page.goto("/en/collections");
    const cardEn = page.locator("main ul > li > a").filter({ hasText: nameEn });
    await expect(cardEn).toHaveAttribute("href", `/en/collections/${slugEn}`);
    await expect(cardEn.locator('[data-room="plum"]')).toBeVisible();
    await page.goto("/es/colecciones");
    const cardEs = page.locator("main ul > li > a").filter({ hasText: nameEs });
    await expect(cardEs).toHaveAttribute("href", `/es/colecciones/${slugEs}`);
    await expect(cardEs.locator('[data-room="plum"]')).toBeVisible();

    // The second collection sits before it. Moving it down by mouse and up by
    // keyboard changes the public order each time.
    const publicOrder = async () => {
      await page.goto("/en/collections");
      const hrefs = await page
        .locator("main ul > li > a")
        .evaluateAll((els) => els.map((el) => el.getAttribute("href")));
      return {
        mine: hrefs.indexOf("/en/collections/" + slugEn),
        other: hrefs.indexOf("/en/collections/e2e-second-" + tag),
      };
    };
    const orderOf = async () => {
      const [a, b] = await Promise.all([
        collectionRow(id),
        collectionRow(otherId),
      ]);
      return (a?.display_order ?? 0) < (b?.display_order ?? 0)
        ? "mine"
        : "other";
    };
    const initial = await publicOrder();
    expect(initial.mine).toBeGreaterThanOrEqual(0);
    expect(initial.other).toBeGreaterThanOrEqual(0);
    expect(initial.other).toBeLessThan(initial.mine);

    await ready(page, "/studio/collections");
    await page
      .getByRole("button", { name: "Move “" + otherEn + "” down", exact: true })
      .click();
    await expect(page.getByTestId("collections-status")).toContainText(
      "“" + otherEn + "” moved to position",
    );
    await expect.poll(orderOf).toBe("mine");
    // The rows change a moment before the action expires the public cache, so
    // wait for the site to catch up instead of reading it once.
    await expect
      .poll(async () => {
        const { mine, other } = await publicOrder();
        return mine < other;
      })
      .toBe(true);

    await ready(page, "/studio/collections");
    await page
      .getByRole("button", { name: "Move “" + otherEn + "” up", exact: true })
      .focus();
    await page.keyboard.press("Enter");
    await expect.poll(orderOf).toBe("other");
    await expect
      .poll(async () => {
        const { mine, other } = await publicOrder();
        return other < mine;
      })
      .toBe(true);

    // Cover: choose an artwork that belongs to the collection.
    await assignArtworkToCollection(artwork.id, id);
    await ready(page, "/studio/collections");
    await pickCollection(page, nameEn).click();
    const form = page.getByTestId("collection-editor");
    await form.getByRole("button", { name: /Cover artwork/ }).click();
    await page
      .getByRole("radiogroup", { name: "Choose the cover artwork" })
      .getByRole("radio", { name: /E2E Throwaway/ })
      .click();
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form.getByText("✓ Saved")).toBeVisible();
    expect((await collectionRow(id))?.cover_artwork_id).toBe(artwork.id);

    // Server guard: no session and a non-artist session are both refused. The
    // saved form is replayed after the collection is changed behind its back.
    await admin().from("collections").update({ room: "mustard" }).eq("id", id);
    const save = actions.filter((a) => a.path === "/studio/collections").at(-1);
    await expectRefused(browser, baseURL!, save, nameEn);
    expect((await collectionRow(id))?.room).toBe("mustard");

    // Unpublish: it leaves the public site again.
    await ready(page, "/studio/collections");
    await page
      .getByRole("switch", { name: `Published on the site: ${nameEn}` })
      .uncheck();
    await expect
      .poll(async () => (await collectionRow(id))?.published)
      .toBe(false);
    await page.goto("/en/collections");
    await expect(
      page.locator("main ul > li > a").filter({ hasText: nameEn }),
    ).toHaveCount(0);

    // A collection that still holds artworks cannot be deleted.
    await ready(page, "/studio/collections");
    await pickCollection(page, nameEn).click();
    await page.getByRole("button", { name: "Delete collection" }).click();
    await expect(page.getByTestId("collections-status")).toContainText(
      "still holds 1 artworks",
    );
    expect(await collectionRow(id)).not.toBeNull();

    // Empty, it can be, after an inline confirmation.
    await assignArtworkToCollection(artwork.id, null);
    await ready(page, "/studio/collections");
    await pickCollection(page, nameEn).click();
    await page.getByRole("button", { name: "Delete collection" }).click();
    await page.getByRole("button", { name: "Yes, delete" }).click();
    await expect(page.getByTestId("collections-status")).toContainText(
      `Deleted “${nameEn}”`,
    );
    expect(await collectionRow(id)).toBeNull();
    // The artwork it held is still there.
    const artworkStillThere = await admin()
      .from("artworks")
      .select("id")
      .eq("id", artwork.id);
    expect(artworkStillThere.data).toHaveLength(1);

    // The second one goes through the studio too, so the public cache expires.
    await pickCollection(page, otherEn).click();
    await page.getByRole("button", { name: "Delete collection" }).click();
    await page.getByRole("button", { name: "Yes, delete" }).click();
    await expect(page.getByTestId("collections-status")).toContainText(
      `Deleted “${otherEn}”`,
    );
    expect(await collectionRow(otherId)).toBeNull();
    await expect
      .poll(
        async () => {
          await page.goto("/en/collections");
          return page
            .locator("main ul > li > a")
            .filter({ hasText: otherEn })
            .count();
        },
        { timeout: 20_000 },
      )
      .toBe(0);
  } finally {
    await context.close();
    for (const id of ids) await purgeCollection(id);
    await cleanupThrowaway(artwork);
  }
});

// --- Sketchbook ------------------------------------------------------------------

test("sketchbook: upload with a caption, public srcset, edit, reorder and delete", async ({
  browser,
  baseURL,
}) => {
  const tag = tagOf();
  const captionEn = `E2E sketch ${tag}`;
  const captionEs = `E2E boceto ${tag}`;
  let sketchId: string | undefined;
  const { context, page } = await openStudio(browser, baseURL!);
  const actions = captureActions(page);
  try {
    await page.goto("/en/sketchbook");
    const before = await page
      .locator("main figure figcaption")
      .allTextContents();

    await ready(page, "/studio/sketchbook");
    const add = page.locator("form").filter({
      has: page.getByRole("heading", { name: "Add a sketch" }),
    });
    await add.getByTestId("upload-sketch").setInputFiles({
      name: "sketch.png",
      mimeType: "image/png",
      buffer: await png(1200, 900, "#b9c4a3"),
    });
    await add.getByLabel("Caption · EN", { exact: true }).fill(captionEn);
    await add.getByLabel("Caption · ES", { exact: true }).fill(captionEs);
    await add.getByRole("button", { name: "Add to the sketchbook" }).click();
    await expect(page.getByTestId("sketchbook-status")).toContainText(
      "Sketch added",
      { timeout: 60_000 },
    );

    const created = await sketchByEnglishCaption(captionEn);
    expect(created).not.toBeNull();
    const id = created!.id;
    sketchId = id;
    const row = await sketchRow(id);
    expect(row?.published).toBe(true);
    const images = await sketchImageRows(id);
    expect(images).toHaveLength(1);
    expect(Object.keys(images[0]!.variants as object)).toEqual(
      expect.arrayContaining(["480", "960"]),
    );
    expect((await sketchFiles(id, "originals")).length).toBe(1);
    expect((await sketchFiles(id, "media")).length).toBeGreaterThan(1);

    // Public: caption, responsive image, appended last.
    await page.goto("/en/sketchbook");
    const figure = page.locator("main figure").filter({ hasText: captionEn });
    await expect(figure).toBeVisible();
    await expect(figure.locator("img")).toHaveAttribute("srcset", /480w/);
    await expect(page.locator("main figure figcaption")).toHaveText([
      ...before,
      captionEn,
    ]);
    await page.goto("/es/cuaderno");
    await expect(
      page.locator("main figure figcaption").filter({ hasText: captionEs }),
    ).toBeVisible();

    // Edit: tape on and a new caption; the tilt stays derived from the id.
    await ready(page, "/studio/sketchbook");
    const item = page.locator(`[data-sketch-id="${id}"]`);
    await item.getByLabel("Tape on the corner").check();
    await item.getByRole("button", { name: "Save", exact: true }).click();
    await expect(item.getByText("✓ Saved")).toBeVisible();
    expect((await sketchRow(id))?.tape).toBe(true);
    await expect(item.getByLabel(/rotation|tilt/i)).toHaveCount(0);

    // Server guard, replaying the save after a change behind its back.
    await admin().from("sketches").update({ tape: false }).eq("id", id);
    const save = actions.filter((a) => a.path === "/studio/sketchbook").at(-1);
    await expectRefused(browser, baseURL!, save, captionEn);
    expect((await sketchRow(id))?.tape).toBe(false);

    // Reorder: one place earlier.
    await ready(page, "/studio/sketchbook");
    const rows = page.getByTestId("sketch-row");
    const n = await rows.count();
    await page
      .getByRole("button", { name: `Move sketch ${n} earlier`, exact: true })
      .click();
    await expect(page.getByTestId("sketchbook-status")).toContainText(
      `Sketch moved to position ${n - 1}`,
    );
    // The studio confirms at once; the server write follows.
    // Leaving the page now would cancel the request: wait for the write.
    await expect.poll(async () => (await sketchRow(id))?.sort).toBe(n - 2);
    await expect
      .poll(
        async () => {
          await page.goto("/en/sketchbook");
          const captions = await page
            .locator("main figure figcaption")
            .allTextContents();
          return captions.length - 1 - captions.indexOf(captionEn);
        },
        { timeout: 20_000 },
      )
      .toBe(1);

    // Delete, after an inline confirmation: row, files and public card go.
    await ready(page, "/studio/sketchbook");
    const target = page.locator(`[data-sketch-id="${id}"]`);
    await target.getByRole("button", { name: /^Delete sketch/ }).click();
    await target.getByRole("button", { name: "Yes, delete" }).click();
    await expect(page.getByTestId("sketchbook-status")).toContainText(
      "Sketch deleted",
    );
    expect(await sketchRow(id)).toBeNull();
    expect(await sketchFiles(id, "originals")).toEqual([]);
    expect(await sketchFiles(id, "media")).toEqual([]);
    await page.goto("/en/sketchbook");
    await expect(page.locator("main figure figcaption")).toHaveText(before);
  } finally {
    await context.close();
    if (sketchId) await purgeSketch(sketchId);
  }
});

// --- Messages ------------------------------------------------------------------

test.describe("messages", () => {
  test.afterAll(async () => {
    await deleteCreatedMessages();
  });

  test("a contact message reaches the inbox, can be read, and deleted", async ({
    browser,
    baseURL,
  }) => {
    const email = uniqueEmail("inbox");
    const { context, page } = await openStudio(browser, baseURL!);
    const actions = captureActions(page);
    try {
      // The public form (it measures how long it was open).
      await ready(page, "/en/contact");
      await page.waitForTimeout(HUMAN_PAUSE_MS);
      await page.getByLabel("Name").fill("Inbox Tester");
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page
        .getByLabel("What kind of little world?")
        .selectOption({ label: "A commission" });
      await page.getByLabel("Message").fill("A message for the inbox test.");
      await page.getByRole("button", { name: "Send message" }).click();
      await expect(page.getByRole("status")).toContainText("Sent.");
      const stored = await messageState(email);
      expect(stored?.read_at).toBeNull();

      // Studio: newest first, unread, with the topic and a mailto link.
      await ready(page, "/studio/messages");
      const row = page.getByTestId("message-row").filter({ hasText: email });
      await expect(row).toHaveAttribute("data-unread", "true");
      await expect(row.getByRole("link", { name: email })).toHaveAttribute(
        "href",
        `mailto:${email}`,
      );
      await expect(row).toContainText("Topic: A commission");
      await expect(row).toContainText("A message for the inbox test.");
      await expect(page.getByTestId("message-row").first()).toContainText(
        email,
      );
      await expect(row.locator("time")).toHaveAttribute(
        "datetime",
        /^\d{4}-\d{2}-\d{2}T/,
      );
      await expect(
        page
          .getByRole("navigation", { name: "Studio sections" })
          .getByRole("link", { name: /^Messages\s*,\s*\d+ unread$/ }),
      ).toBeVisible();

      // Mark read, then unread, then read again; it persists.
      await row
        .getByRole("button", {
          name: "Mark the message from Inbox Tester as read",
        })
        .click();
      await expect(row).toHaveAttribute("data-unread", "false");
      await expect
        .poll(async () => (await messageState(email))?.read_at ?? null)
        .not.toBeNull();
      await row
        .getByRole("button", {
          name: "Mark the message from Inbox Tester as unread",
        })
        .click();
      await expect(row).toHaveAttribute("data-unread", "true");
      await expect
        .poll(async () => (await messageState(email))?.read_at ?? null)
        .toBeNull();

      // Server guard: replaying the captured actions changes nothing.
      const markRead = actions.find(
        (a) => a.path === "/studio/messages" && a.body?.includes("true"),
      );
      await expectRefused(browser, baseURL!, markRead, email);
      expect((await messageState(email))?.read_at).toBeNull();

      await row
        .getByRole("button", {
          name: "Mark the message from Inbox Tester as read",
        })
        .click();
      await expect
        .poll(async () => (await messageState(email))?.read_at ?? null)
        .not.toBeNull();
      await page.reload();
      await expect(
        page.getByTestId("message-row").filter({ hasText: email }),
      ).toHaveAttribute("data-unread", "false");

      // Delete with an inline confirmation (keep it first).
      const same = page.getByTestId("message-row").filter({ hasText: email });
      await same
        .getByRole("button", { name: "Delete the message from Inbox Tester" })
        .click();
      await same.getByRole("button", { name: "Keep it" }).click();
      expect(await messageState(email)).not.toBeNull();
      await same
        .getByRole("button", { name: "Delete the message from Inbox Tester" })
        .click();
      await same.getByRole("button", { name: "Yes, delete" }).click();
      await expect(page.getByText("Message deleted")).toBeVisible();
      await expect(
        page.getByTestId("message-row").filter({ hasText: email }),
      ).toHaveCount(0);
      expect(await messageState(email)).toBeNull();
    } finally {
      await context.close();
    }
  });
});

// --- Settings --------------------------------------------------------------------

test("settings: tagline, contact email per language and default language reach the public site", async ({
  browser,
  baseURL,
}) => {
  const original = await readSettings();
  const tag = tagOf();
  const tagline = `E2E tagline ${tag}`;
  const contactEs = `hola-${tag}@dakola.test`;
  const { context, page } = await openStudio(browser, baseURL!);
  const actions = captureActions(page);
  try {
    await ready(page, "/studio/settings");
    // The sign-in address is shown, read only.
    await expect(
      page.getByLabel("Sign-in email", { exact: true }),
    ).toHaveAttribute("readonly", "");
    await page.getByLabel("Tagline · EN", { exact: true }).fill(tagline);
    await page
      .getByLabel("Contact email shown · ES", { exact: true })
      .fill(contactEs);
    await page.getByLabel("Default language of the site").selectOption("es");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("✓ Saved")).toBeVisible();

    // A bad value is refused inline, nothing is saved.
    await page
      .getByLabel("Contact email shown · EN", { exact: true })
      .fill("not-an-email");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(
      page.getByText("Use an email address like name@example.com."),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Nothing was saved yet. Please check the fields marked below.",
      ),
    ).toBeVisible();
    const afterBad = await readSettings();
    expect(
      afterBad.translations.find((t) => t.locale === "en")?.contact_email,
    ).toBe(original.translations.find((t) => t.locale === "en")?.contact_email);
    await page
      .getByLabel("Contact email shown · EN", { exact: true })
      .fill(
        original.translations.find((t) => t.locale === "en")?.contact_email ??
          "",
      );

    // Public: footer tagline (EN), and the Spanish contact email in the footer
    // and on the contact page, while English keeps its own.
    const enEmail =
      original.translations.find((t) => t.locale === "en")?.contact_email ?? "";
    await page.goto("/en/contact");
    await expect(page.locator("footer")).toContainText(tagline);
    await expect(
      page.locator('footer a[href="mailto:' + enEmail + '"]'),
    ).toHaveCount(1);
    await page.goto("/es/contacto");
    await expect(
      page.locator('main a[href="mailto:' + contactEs + '"]'),
    ).toHaveCount(1);
    await expect(
      page.locator('footer a[href="mailto:' + contactEs + '"]'),
    ).toHaveCount(1);

    // Default language: used when neither cookie nor browser decides.
    const visitor = await request.newContext({
      baseURL,
      extraHTTPHeaders: { "accept-language": "fr" },
    });
    try {
      const response = await visitor.get("/", { maxRedirects: 0 });
      expect(response.headers()["location"] ?? "").toMatch(/\/es$/);
    } finally {
      await visitor.dispose();
    }

    // Server guard: the saved form replayed after a change behind its back.
    const save = actions.filter((a) => a.path === "/studio/settings").at(-1);
    await admin()
      .from("settings_translations")
      .update({ tagline: "guard check" })
      .eq("locale", "en");
    await expectRefused(browser, baseURL!, save, tagline);
    const after = await readSettings();
    expect(after.translations.find((t) => t.locale === "en")?.tagline).toBe(
      "guard check",
    );
  } finally {
    // Put the stored values back, then save once through the studio so the
    // public pages (cached under the settings tag) show them again.
    await restoreSettings(original);
    try {
      await ready(page, "/studio/settings");
      await page.getByRole("button", { name: "Save settings" }).click();
      await expect(page.getByText("✓ Saved")).toBeVisible();
    } finally {
      await context.close();
    }
  }

  // Restored: the public site is back to what it was.
  const restored = await browser.newContext({ baseURL });
  try {
    const visitorPage = await restored.newPage();
    await visitorPage.goto("/en/contact");
    await expect(visitorPage.locator("footer")).not.toContainText(tagline);
    await visitorPage.goto("/es/contacto");
    await expect(
      visitorPage.locator('footer a[href="mailto:' + contactEs + '"]'),
    ).toHaveCount(0);
  } finally {
    await restored.close();
  }
});

test("settings: the first save on a database with no settings rows creates them", async ({
  browser,
  baseURL,
}) => {
  const backup = await backupSettingsRows();
  const tag = tagOf();
  const tagline = `Fresh tagline ${tag}`;
  const { context, page } = await openStudio(browser, baseURL!);
  try {
    await deleteSettingsRows();
    expect(await settingsRowCounts()).toEqual({ settings: 0, translations: 0 });

    // The form opens blank instead of failing.
    await ready(page, "/studio/settings");
    await page.getByLabel("Name", { exact: true }).fill("Fresh DAKOLA");
    await page.getByLabel("Tagline · EN", { exact: true }).fill(tagline);
    await page
      .getByLabel("Contact email shown · EN", { exact: true })
      .fill(`fresh-${tag}@dakola.test`);
    await page
      .getByLabel("Contact email shown · ES", { exact: true })
      .fill(`fresh-es-${tag}@dakola.test`);
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("✓ Saved")).toBeVisible();

    expect(await settingsRowCounts()).toEqual({ settings: 1, translations: 2 });

    // The public site shows what was just created.
    const visitor = await browser.newContext({ baseURL });
    try {
      const visitorPage = await visitor.newPage();
      await visitorPage.goto("/en/contact");
      await expect(visitorPage.locator("footer")).toContainText(tagline);
    } finally {
      await visitor.close();
    }
  } finally {
    // Put the original rows back, then save once through the studio so the
    // cached public pages show them again.
    await restoreSettingsRows(backup);
    try {
      await ready(page, "/studio/settings");
      await page.getByRole("button", { name: "Save settings" }).click();
      await expect(page.getByText("✓ Saved")).toBeVisible();
    } finally {
      await context.close();
    }
  }
});

test("settings: site title and description become the public titles and descriptions", async ({
  browser,
  baseURL,
}) => {
  const original = await readSettings();
  const tag = tagOf();
  const title = `E2E Site ${tag}`;
  const description = `E2E site description ${tag}, long enough to count.`;
  const { context, page } = await openStudio(browser, baseURL!);
  const metaContent = (selector: string) =>
    page.locator(selector).first().getAttribute("content");
  try {
    await ready(page, "/studio/settings");
    await page.getByLabel("Site title · EN", { exact: true }).fill(title);
    await page
      .getByLabel("Description · EN", { exact: true })
      .fill(description);
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("✓ Saved")).toBeVisible();

    // Home: the site title and description themselves.
    await page.goto("/en");
    await expect(page).toHaveTitle(title);
    expect(await metaContent('meta[name="description"]')).toBe(description);
    expect(await metaContent('meta[property="og:title"]')).toBe(title);

    // Other pages: suffixed with the short name; a page without its own description
    // (an artwork with none) takes the site description.
    await page.goto("/en/about");
    await expect(page).toHaveTitle("About — DAKOLA");
    await page.goto("/en/collections");
    await expect(page).toHaveTitle("Collections — DAKOLA");

    // Spanish keeps its own (unchanged) title.
    await page.goto("/es");
    await expect(page).toHaveTitle(
      original.translations.find((t) => t.locale === "es")?.site_title ??
        "DAKOLA",
    );

    // Emptying the fields falls back to the built-in text.
    await ready(page, "/studio/settings");
    await page.getByLabel("Site title · EN", { exact: true }).fill("");
    await page.getByLabel("Description · EN", { exact: true }).fill("");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("✓ Saved")).toBeVisible();
    await page.goto("/en");
    await expect(page).toHaveTitle("DAKOLA");
    expect(await metaContent('meta[name="description"]')).toMatch(
      /bilingual illustration portfolio/,
    );
  } finally {
    await restoreSettings(original);
    try {
      await ready(page, "/studio/settings");
      await page.getByRole("button", { name: "Save settings" }).click();
      await expect(page.getByText("✓ Saved")).toBeVisible();
    } finally {
      await context.close();
    }
  }
});
