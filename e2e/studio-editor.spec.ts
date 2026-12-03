import {
  expect,
  request,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import sharp from "sharp";
import {
  VISITOR,
  artistStorageState,
  signInThroughForm,
} from "./support/studio-auth";
import {
  artworkByEnglishSlug,
  artworkRow,
  downloadRows,
  imageRows,
  listStorageFiles,
  publicMediaUrl,
  purgeArtwork,
} from "./support/studio-admin";

/**
 * The artwork editor and media pipeline, end to end. This file creates and
 * removes artworks that the public site shows, so it runs in its own Playwright
 * project after every other spec (see playwright.config.ts) and one test at a time.
 */
test.describe.configure({ mode: "serial" });

const NOT_FOUND = /Nobody lives here\.|Aquí no vive nadie\./;

interface CapturedAction {
  headers: Record<string, string>;
  body: string | null;
}

async function png(width: number, height: number, color: string) {
  return sharp({
    create: { width, height, channels: 3, background: color },
  })
    .png()
    .toBuffer();
}

function file(name: string, buffer: Buffer) {
  return { name, mimeType: "image/png", buffer };
}

/** Records every Server Action request the page makes, to replay without a session. */
function captureActions(page: Page): CapturedAction[] {
  const captured: CapturedAction[] = [];
  page.on("request", (req) => {
    const headers = req.headers();
    if (headers["next-action"]) {
      captured.push({ headers, body: req.postData() });
    }
  });
  return captured;
}

async function replay(
  context: APIRequestContext,
  action: CapturedAction,
): Promise<{ status: number; body: string; redirect: string | undefined }> {
  const response = await context.post("/studio/artworks/new", {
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

async function openEditor(
  browser: Parameters<Parameters<typeof test>[2]>[0]["browser"],
  baseURL: string,
) {
  const context = await browser.newContext({
    baseURL,
    storageState: await artistStorageState(browser, baseURL),
  });
  return { context, page: await context.newPage() };
}

function saveButton(page: Page) {
  return page.getByRole("button", { name: "Save", exact: true });
}

function field(page: Page, label: string) {
  return page.getByLabel(label, { exact: true }).filter({ visible: true });
}

/** A page left behind by client navigation stays mounted but hidden. */
function visible(page: Page, testId: string) {
  return page.getByTestId(testId).filter({ visible: true });
}

test("a calm inline error for a slug another artwork uses, and for a bad year", async ({
  browser,
  baseURL,
}) => {
  const { context, page } = await openEditor(browser, baseURL!);
  const actions = captureActions(page);
  try {
    await page.goto("/studio/artworks/new");
    await expect(
      page.getByRole("heading", { level: 1, name: "New artwork" }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    // Pictures wait until the artwork exists.
    await expect(
      page.getByText("Save the artwork once, then you can add pictures."),
    ).toBeVisible();

    await field(page, "Title · EN").fill("The Frog Who Dressed Up");
    await expect(field(page, "Slug · EN")).toHaveValue(
      "the-frog-who-dressed-up",
    );
    await saveButton(page).click();
    await expect(
      page.getByText(
        "Another artwork already uses this slug. Try a different one.",
      ),
    ).toBeVisible();
    await expect(field(page, "Slug · EN")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(
      await artworkByEnglishSlug("the-frog-who-dressed-up"),
    ).not.toBeNull();
    await expect(page).toHaveURL(/\/studio\/artworks\/new$/);

    await field(page, "Slug · EN").fill("a-new-frog-slug");
    await field(page, "Year").fill("abc");
    await saveButton(page).click();
    await expect(
      page.getByText("Use a four-digit year, like 2025."),
    ).toBeVisible();
    expect(await artworkByEnglishSlug("a-new-frog-slug")).toBeNull();

    // The same Server Action without a session never gets as far as the form.
    const anonymous = await request.newContext({ baseURL: baseURL! });
    const saveRequest = actions.find((a) =>
      a.body?.includes("a-new-frog-slug"),
    );
    expect(saveRequest).toBeDefined();
    const denied = await replay(anonymous, saveRequest!);
    expect(denied.redirect ?? "").toContain("/studio/login");
    expect(denied.body).not.toContain("invalid");
    expect(denied.body).not.toContain("yearInvalid");
    await anonymous.dispose();
  } finally {
    await context.close();
  }
});

test("create, translate, publish, edit, reorder, toggle and unpublish an artwork", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(300_000);
  const tag = Date.now().toString(36);
  const titleEn = `E2E Moth ${tag}`;
  const slugEn = `e2e-moth-${tag}`;
  const titleEs = `Polilla E2E ${tag}`;
  const slugEs = `polilla-e2e-${tag}`;

  const { context, page } = await openEditor(browser, baseURL!);
  const actions = captureActions(page);
  const visitor = await context.newPage(); // public pages
  let artworkId: string | undefined;

  const publicEn = () => visitor.goto(`/en/artwork/${slugEn}`);
  const savedNotice = () => page.getByText("✓ Saved").filter({ visible: true });

  try {
    // --- Create: English words, then try to publish with no picture ------
    await page.goto("/studio/artworks/new");
    await page.waitForLoadState("networkidle");
    await field(page, "Title · EN").fill(titleEn);
    await expect(field(page, "Slug · EN")).toHaveValue(slugEn);
    await field(page, "Description · EN").fill("A moth in a very small hat.");
    await field(page, "Story · EN").fill(
      "It was waiting for the lamp to go out.",
    );
    await page.getByRole("radio", { name: "Published" }).click();
    await saveButton(page).click();

    const banner = visible(page, "editor-banner");
    await expect(banner).toContainText(
      "It can't be published yet. Still needed:",
    );
    await expect(banner).toContainText("A main picture");
    await expect(banner).toContainText(
      "Alt text for the main picture, in English",
    );
    await expect(banner).toContainText("Nothing was saved.");
    expect(await artworkByEnglishSlug(slugEn)).toBeNull();
    // The control went back to what is stored (nothing yet: a draft).
    await expect(page.getByRole("radio", { name: "Draft" })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    // --- Save as a draft: the editor continues at the artwork's own page --
    await saveButton(page).click();
    await expect(page).toHaveURL(/\/studio\/artworks\/[0-9a-f-]{36}$/);
    artworkId = page.url().split("/").pop()!;
    const draft = await artworkRow(artworkId);
    expect(draft?.status).toBe("draft");
    expect((await artworkByEnglishSlug(slugEn))?.id).toBe(artworkId);
    await expect(
      page.getByRole("heading", { level: 1, name: titleEn }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");

    // Going back to "new" by client navigation starts from a blank form.
    await page.getByRole("link", { name: "← Illustrations" }).click();
    await page.getByRole("link", { name: "+ Add new artwork" }).click();
    await expect(page).toHaveURL(/\/studio\/artworks\/new$/);
    await expect(field(page, "Title · EN")).toHaveValue("");
    await expect(field(page, "Plate number")).toHaveValue(
      String((draft?.plate_no ?? 0) + 1),
    );
    await page.goto(`/studio/artworks/${artworkId}`);
    await page.waitForLoadState("networkidle");

    // --- Media pipeline: upload the main picture --------------------------
    await visible(page, "upload-main").setInputFiles(
      file("moth.png", await png(1200, 1600, "#c4672f")),
    );
    await expect(visible(page, "main-picture")).toBeVisible({
      timeout: 60_000,
    });
    await expect(visible(page, "pictures-status")).toContainText(
      "Picture added",
    );
    const mainImg = visible(page, "main-picture").locator("img");
    await expect
      .poll(() => mainImg.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);

    const [main] = await imageRows(artworkId);
    expect(main?.kind).toBe("main");
    expect(Object.keys(main?.variants as object)).toEqual(["480", "960"]);
    expect([main?.width, main?.height]).toEqual([960, 1280]);
    expect((await artworkRow(artworkId))?.ratio).toBe("3/4");
    const folder = `artworks/${artworkId}/${main?.id}`;
    expect(await listStorageFiles("media", `artworks/${artworkId}`)).toEqual([
      `${folder}/480.webp`,
      `${folder}/960.webp`,
    ]);
    // The original stays in the private bucket and nowhere public.
    expect(
      await listStorageFiles("originals", `artworks/${artworkId}`),
    ).toEqual([`${folder}/original.png`]);
    expect(main?.original_path).toBe(`${folder}/original.png`);
    const derivative = await sharp(
      Buffer.from(
        await (await fetch(publicMediaUrl(`${folder}/960.webp`))).arrayBuffer(),
      ),
    ).metadata();
    expect([derivative.format, derivative.width, derivative.height]).toEqual([
      "webp",
      960,
      1280,
    ]);

    // --- Publish needs alt text for the main picture ----------------------
    await page.getByRole("radio", { name: "Published" }).click();
    await saveButton(page).click();
    await expect(banner).toContainText(
      "Alt text for the main picture, in English",
    );
    await expect(banner).not.toContainText("A main picture");
    expect((await artworkRow(artworkId))?.status).toBe("draft");

    await field(page, "Image alt text · EN").fill("A moth wearing a tiny hat");
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await page.getByRole("radio", { name: "Published" }).click();
    await saveButton(page).click();
    await expect(savedNotice()).toBeVisible();
    await expect(page.getByText("Unsaved changes")).toHaveCount(0);
    expect((await artworkRow(artworkId))?.status).toBe("published");

    // Visible on the public site at once, with derivatives and no original.
    await publicEn();
    await expect(
      visitor.getByRole("heading", { level: 1, name: titleEn }),
    ).toBeVisible();
    const srcset = await visitor
      .locator(`img[srcset*="/media/artworks/${artworkId}/"]`)
      .first()
      .getAttribute("srcset");
    expect(srcset).toContain(`${folder}/480.webp 480w`);
    expect(srcset).toContain(`${folder}/960.webp 960w`);
    expect(await visitor.content()).not.toMatch(
      /storage\/v1\/object\/[^"' ]*originals/,
    );

    // Published content reaches the sitemap and gets its own card made from
    // the derivative; only the English slug exists so far.
    const sitemapPaths = async () =>
      [
        ...(await (await visitor.request.get("/sitemap.xml")).text()).matchAll(
          /<loc>([^<]+)<\/loc>/g,
        ),
      ].map((m) => new URL(m[1]!).pathname);
    await expect.poll(sitemapPaths).toContain(`/en/artwork/${slugEn}`);
    expect(await sitemapPaths()).not.toContain(`/es/obra/${slugEs}`);
    const cardUrl = await visitor
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    const card = await visitor.request.get(new URL(cardUrl!).pathname);
    expect(card.status()).toBe(200);
    expect(card.headers()["content-type"]).toBe("image/png");

    // --- Spanish, with its own slug ---------------------------------------
    await page.getByRole("tab", { name: /^ES/ }).click();
    await expect(
      page.getByText("Spanish isn't finished.", { exact: false }),
    ).toBeVisible();
    // Reloaded after the English-only save: the slug is not shared, and the
    // Spanish one is empty until its title is typed (no English-slug leftover).
    await expect(
      page.getByLabel("Use the same slug for both languages"),
    ).not.toBeChecked();
    await expect(field(page, "Slug · ES")).toHaveValue("");
    await field(page, "Title · ES").fill(titleEs);
    await field(page, "Description · ES").fill(
      "Una polilla con un sombrero chico.",
    );
    await field(page, "Story · ES").fill(
      "Esperaba a que se apagara la lámpara.",
    );
    await field(page, "Image alt text · ES").fill("Una polilla con sombrero");
    await expect(page.getByRole("tab", { name: /^ES/ })).toHaveText("ES ✓");
    await expect(page.getByText("Spanish isn't finished.")).toHaveCount(0);
    await expect(field(page, "Slug · ES")).toHaveValue(slugEs); // suggested from its title
    await saveButton(page).click();
    await expect(savedNotice()).toBeVisible();

    await visitor.goto(`/es/obra/${slugEs}`);
    await expect(
      visitor.getByRole("heading", { level: 1, name: titleEs }),
    ).toBeVisible();

    // --- Edit the title: the public page follows immediately --------------
    await page.getByRole("tab", { name: /^EN/ }).click();
    await field(page, "Title · EN").fill(`${titleEn} edited`);
    await expect(field(page, "Slug · EN")).toHaveValue(slugEn); // never moves on its own
    await saveButton(page).click();
    await expect(savedNotice()).toBeVisible();
    await publicEn();
    await expect(
      visitor.getByRole("heading", { level: 1, name: `${titleEn} edited` }),
    ).toBeVisible();

    // --- Process images: upload, caption, reorder -------------------------
    await visible(page, "upload-process").setInputFiles([
      file("one.png", await png(900, 1200, "#d3a238")),
      file("two.png", await png(900, 1200, "#2f5d5e")),
      file("three.png", await png(900, 1200, "#5b3b5a")),
    ]);
    const pictures = visible(page, "list-process").getByTestId("picture");
    await expect(pictures).toHaveCount(3, { timeout: 120_000 });
    for (const [i, caption] of ["One", "Two", "Three"].entries()) {
      await pictures.nth(i).getByLabel("Caption · EN").fill(caption);
    }
    await saveButton(page).click();
    await expect(savedNotice()).toBeVisible();

    const ids = () =>
      pictures.evaluateAll((els) =>
        els.map((el) => el.getAttribute("data-image-id")),
      );
    const captions = () =>
      pictures.evaluateAll((els) =>
        els.map(
          (el) => (el.querySelector("input") as HTMLInputElement | null)?.value,
        ),
      );
    const dbOrder = async () =>
      (await imageRows(artworkId!))
        .filter((r) => r.kind === "process")
        .map((r) => r.id);

    const initialIds = await ids();
    expect(await dbOrder()).toEqual(initialIds);

    await page.getByRole("button", { name: "Move picture 3 earlier" }).click();
    await expect(visible(page, "pictures-status")).toContainText(
      "Picture moved to position 2",
    );
    expect(await captions()).toEqual(["One", "Three", "Two"]);
    await expect
      .poll(dbOrder)
      .toEqual([initialIds[0], initialIds[2], initialIds[1]]);

    // Persisted: still in that order after a reload, and on the public page.
    await page.reload();
    await expect(pictures).toHaveCount(3);
    expect(await captions()).toEqual(["One", "Three", "Two"]);
    await publicEn();
    expect(await visitor.getByText(/^0[123] · /).allTextContents()).toEqual([
      "01 · One",
      "02 · Three",
      "03 · Two",
    ]);

    // Drag the first picture (both ends must be on screen: use a tall window).
    await page.setViewportSize({ width: 1280, height: 2600 });
    await page.waitForLoadState("networkidle");
    await pictures
      .nth(0)
      .getByRole("img", { name: "Drag picture 1 to reorder" })
      .dragTo(pictures.nth(2));
    await expect(visible(page, "pictures-status")).toContainText(
      "Picture moved to position 3",
    );
    await expect.poll(captions).toEqual(["Three", "Two", "One"]);
    await expect
      .poll(dbOrder)
      .toEqual([initialIds[2], initialIds[1], initialIds[0]]);

    // --- Remove a picture: row and files go --------------------------------
    const removedId = (await ids())[0]!;
    const removedRow = (await imageRows(artworkId)).find(
      (r) => r.id === removedId,
    )!;
    await page.getByRole("button", { name: "Remove picture 1" }).click();
    await page.getByRole("button", { name: "Yes, remove" }).click();
    await expect(visible(page, "pictures-status")).toContainText(
      "Picture removed",
    );
    await expect(pictures).toHaveCount(2);
    expect((await imageRows(artworkId)).some((r) => r.id === removedId)).toBe(
      false,
    );
    expect(
      await listStorageFiles("originals", `artworks/${artworkId}`),
    ).not.toContain(removedRow.original_path);
    expect(
      (await listStorageFiles("media", `artworks/${artworkId}`)).some((p) =>
        p.includes(removedId),
      ),
    ).toBe(false);

    // --- Section toggles map to the public page ----------------------------
    await publicEn();
    await expect(
      visitor.getByRole("heading", { name: "The making of" }),
    ).toBeVisible();
    await page.getByRole("switch", { name: "Show process" }).uncheck();
    await saveButton(page).click();
    await expect(savedNotice()).toBeVisible();
    await publicEn();
    await expect(
      visitor.getByRole("heading", { level: 1, name: `${titleEn} edited` }),
    ).toBeVisible();
    await expect(
      visitor.getByRole("heading", { name: "The making of" }),
    ).toHaveCount(0);

    // --- Downloads: wallpapers and print file from the main picture --------
    expect(await downloadRows(artworkId)).toEqual([]);
    await page.getByRole("switch", { name: "Enable downloads" }).check();
    await saveButton(page).click();
    // This save renders two wallpapers and a print file, slow under load.
    await expect(savedNotice()).toBeVisible({ timeout: 30_000 });
    const downloads = await downloadRows(artworkId);
    expect(downloads.map((d) => d.kind).sort()).toEqual([
      "desktop",
      "phone",
      "print",
    ]);
    const sizeOf = async (path: string) => {
      const bytes = Buffer.from(
        await (await fetch(publicMediaUrl(path))).arrayBuffer(),
      );
      const meta = await sharp(bytes).metadata();
      return [meta.format, meta.width, meta.height];
    };
    const byKind = Object.fromEntries(downloads.map((d) => [d.kind, d.path]));
    expect(await sizeOf(byKind.phone!)).toEqual(["jpeg", 1170, 2532]);
    expect(await sizeOf(byKind.desktop!)).toEqual(["jpeg", 2560, 1440]);
    expect(await sizeOf(byKind.print!)).toEqual(["jpeg", 1200, 1600]);
    await publicEn();
    await expect(
      visitor.getByRole("heading", { name: "Take it with you" }),
    ).toBeVisible();

    // --- Server Actions refuse everyone who is not the artist --------------
    const upload = actions.find((a) => a.body?.includes("contentType"));
    expect(upload).toBeDefined();
    const anonymous = await request.newContext({ baseURL: baseURL! });
    const asAnonymous = await replay(anonymous, upload!);
    expect(asAnonymous.redirect ?? "").toContain("/studio/login");
    expect(asAnonymous.body).not.toContain("token");
    await anonymous.dispose();

    const visitorContext = await browser.newContext({ baseURL: baseURL! });
    const visitorPage = await visitorContext.newPage();
    await signInThroughForm(visitorPage, VISITOR);
    await expect(visitorPage.locator("form").getByRole("alert")).toBeVisible();
    const asVisitor = await replay(visitorContext.request, upload!);
    expect(asVisitor.redirect ?? "").toContain("/studio/login");
    expect(asVisitor.body).not.toContain("token");
    await visitorContext.close();

    // --- Unpublish: the public page is gone at once ------------------------
    await page.getByRole("radio", { name: "Draft" }).click();
    await saveButton(page).click();
    await expect(savedNotice()).toBeVisible();
    expect((await artworkRow(artworkId))?.status).toBe("draft");
    for (const path of [`/en/artwork/${slugEn}`, `/es/obra/${slugEs}`]) {
      await visitor.goto(path);
      await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(
        NOT_FOUND,
      );
    }
    await expect.poll(sitemapPaths).not.toContain(`/en/artwork/${slugEn}`);
    expect(await sitemapPaths()).not.toContain(`/es/obra/${slugEs}`);
  } finally {
    if (!artworkId) {
      artworkId = (await artworkByEnglishSlug(slugEn))?.id;
    }
    if (artworkId) await purgeArtwork(artworkId);
    await context.close();
  }
});

test("a picture that is too big or the wrong type is refused before any upload", async ({
  browser,
  baseURL,
}) => {
  const tag = Date.now().toString(36);
  const { context, page } = await openEditor(browser, baseURL!);
  let artworkId: string | undefined;
  try {
    await page.goto("/studio/artworks/new");
    await page.waitForLoadState("networkidle");
    await field(page, "Title · EN").fill(`E2E Refusal ${tag}`);
    await saveButton(page).click();
    await expect(page).toHaveURL(/\/studio\/artworks\/[0-9a-f-]{36}$/);
    artworkId = page.url().split("/").pop()!;
    await page.waitForLoadState("networkidle");

    await visible(page, "upload-main").setInputFiles({
      name: "notes.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4"),
    });
    await expect(visible(page, "pictures-status")).toContainText(
      "That file type isn't supported.",
    );
    await visible(page, "upload-main").setInputFiles({
      name: "huge.png",
      mimeType: "image/png",
      buffer: Buffer.alloc(31 * 1024 * 1024),
    });
    await expect(visible(page, "pictures-status")).toContainText(
      "That file is too big.",
    );
    expect(await imageRows(artworkId)).toEqual([]);
    expect(
      await listStorageFiles("originals", `artworks/${artworkId}`),
    ).toEqual([]);
  } finally {
    if (!artworkId) artworkId = undefined;
    if (artworkId) await purgeArtwork(artworkId);
    await context.close();
  }
});
