import { expect, test, type Page } from "@playwright/test";
import { hashIp } from "../src/modules/messages/infrastructure/ip-hash";
import { localSupabase } from "./support/local-supabase";
import {
  deleteCreatedMessages,
  messagesFrom,
  uniqueEmail,
} from "./support/messages-admin";

const CONTACT = { en: "/en/contact", es: "/es/contacto" };

/** The form measures how long it was open; a person needs a couple of seconds. */
const HUMAN_PAUSE_MS = 2300;

test.afterAll(async () => {
  await deleteCreatedMessages();
});

async function openForm(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle"); // hydrated: the action is wired
}

test("contact shows the invitation, email and Instagram in both languages", async ({
  page,
}) => {
  await page.goto(CONTACT.en);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Want to make something together?",
  );
  await expect(
    page.getByText("Have a little world of your own?"),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "hello@dakola.studio" }),
  ).toHaveAttribute("href", "mailto:hello@dakola.studio");
  await expect(
    page.getByRole("main").getByRole("link", { name: "@DAKOLA__" }),
  ).toHaveAttribute("href", "https://instagram.com/DAKOLA__");
  await expect(page.getByText("I answer slowly, but I answer")).toBeVisible();

  await page.goto(CONTACT.es);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "¿Hacemos algo juntos?",
  );
  await expect(
    page.getByText("¿Tienes un pequeño mundo propio?"),
  ).toBeVisible();
  await expect(page.getByLabel("Correo electrónico")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Enviar mensaje" }),
  ).toBeVisible();
  const options = await page
    .getByLabel("¿Qué clase de pequeño mundo?")
    .locator("option")
    .allTextContents();
  expect(options).toEqual([
    "Editorial",
    "Diseño de personajes",
    "Un encargo",
    "Una colaboración",
    "Todavía no sé",
  ]);
});

test("an invalid submit shows inline errors and focuses the first invalid field", async ({
  page,
}) => {
  await openForm(page, CONTACT.en);
  await page.getByRole("button", { name: "Send message" }).click();

  const name = page.getByLabel("Name");
  const email = page.getByLabel("Email", { exact: true });
  const message = page.getByLabel("Message");
  await expect(page.getByText("Please tell me your name.")).toBeVisible();
  await expect(
    page.getByText("Please add your email so I can answer."),
  ).toBeVisible();
  await expect(page.getByText("Please write a few words.")).toBeVisible();

  for (const field of [name, email, message]) {
    await expect(field).toHaveAttribute("aria-invalid", "true");
    const describedBy = await field.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    await expect(page.locator(`#${describedBy}`)).toBeVisible();
  }
  await expect(name).toBeFocused();

  // Fixing the first problem moves focus to the next one.
  await name.fill("Ana");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(email).toBeFocused();
  await expect(name).not.toHaveAttribute("aria-invalid", "true");

  await email.fill("not-an-email");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.getByText("That email doesn't look right. Is something missing?"),
  ).toBeVisible();
  await expect(email).toBeFocused();
  // What the visitor typed is kept.
  await expect(name).toHaveValue("Ana");
  await expect(email).toHaveValue("not-an-email");
});

test("a valid submit confirms inline and stores the message", async ({
  page,
}) => {
  const email = uniqueEmail("valid");
  await openForm(page, CONTACT.es);
  await page.waitForTimeout(HUMAN_PAUSE_MS);
  await page.getByLabel("Nombre").fill("Lucía");
  await page.getByLabel("Correo electrónico").fill(email);
  await page
    .getByLabel("¿Qué clase de pequeño mundo?")
    .selectOption({ label: "Un encargo" });
  await page.getByLabel("Mensaje").fill("Hola, tengo una media idea.");
  await page.getByRole("button", { name: "Enviar mensaje" }).click();

  await expect(page.getByRole("status")).toHaveText(
    "✓ Enviado. Ya va cruzando los helechos.",
  );
  // Inline: no modal, no navigation; the form is emptied.
  await expect(page).toHaveURL(/\/es\/contacto$/);
  await expect(page.getByLabel("Nombre")).toHaveValue("");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const rows = await messagesFrom(email);
  expect(rows).toEqual([
    {
      name: "Lucía",
      email,
      project_type: "commission",
      message: "Hola, tengo una media idea.",
      locale: "es",
      // Behind the proxy the sender is hashed (HMAC), never stored raw.
      ip_hash: expect.stringMatching(/^[0-9a-f]{64}$/),
    },
  ]);
});

test("a filled honeypot is silently accepted but not stored", async ({
  page,
}) => {
  const email = uniqueEmail("honeypot");
  await openForm(page, CONTACT.en);
  await page.waitForTimeout(HUMAN_PAUSE_MS);
  await page.getByLabel("Name").fill("Bot");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Message").fill("Buy my things");
  await page.locator("input[name='hp_url']").evaluate((el) => {
    (el as HTMLInputElement).value = "http://spam.example";
  });
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.getByRole("status")).toHaveText(
    "✓ Sent. It's on its way through the ferns.",
  );
  await page.waitForTimeout(500);
  expect(await messagesFrom(email)).toEqual([]);
});

test("a form sent faster than a person could asks to try again and stores nothing", async ({
  page,
}) => {
  const email = uniqueEmail("fast");
  await openForm(page, CONTACT.en);
  await page.locator("form").evaluate((form, address) => {
    const f = form as HTMLFormElement;
    (f.elements.namedItem("name") as HTMLInputElement).value = "Quick";
    (f.elements.namedItem("email") as HTMLInputElement).value = address;
    (f.elements.namedItem("message") as HTMLInputElement).value = "Hi";
    f.requestSubmit();
  }, email);

  await expect(page.locator("form [role=alert]")).toHaveText(
    "That was quick! Give it a second and send it again.",
  );
  expect(await messagesFrom(email)).toEqual([]);
  // The text is kept so retrying is one click.
  await expect(page.getByLabel("Message")).toHaveValue("Hi");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("errors and the confirmation work as plain form posts", async ({
    page,
  }) => {
    const email = uniqueEmail("nojs");
    await page.goto(CONTACT.en);
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Please tell me your name.")).toBeVisible();
    await expect(page.getByLabel("Name")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    // The first invalid field is autofocused by the server-rendered markup.
    await expect(page.getByLabel("Name")).toBeFocused();

    await page.getByLabel("Name").fill("Sin JS");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Message").fill("Works without scripts.");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByRole("status")).toHaveText(
      "✓ Sent. It's on its way through the ferns.",
    );
    const rows = await messagesFrom(email);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "Sin JS", locale: "en" });
  });
});

test.describe("rate limit", () => {
  test.use({ javaScriptEnabled: false });
  const ip = `198.51.100.${Math.floor(Math.random() * 200) + 20}`;
  test.use({ extraHTTPHeaders: { "x-forwarded-for": ip } });

  test("blocks a sender after five messages in an hour, storing only a hash", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const stored: string[] = [];
    for (let i = 0; i < 6; i++) {
      const email = uniqueEmail(`rate${i}`);
      await page.goto(CONTACT.en);
      await page.getByLabel("Name").fill("Rate");
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByLabel("Message").fill(`Message ${i}`);
      await page.getByRole("button", { name: "Send message" }).click();
      if (i < 5) {
        await expect(page.getByRole("status")).toContainText("Sent");
        stored.push(email);
      } else {
        await expect(page.locator("form [role=alert]")).toHaveText(
          "You've sent a few messages already. Please try again a little later.",
          { timeout: 15_000 },
        );
        expect(await messagesFrom(email)).toEqual([]);
      }
    }
    const [first] = await messagesFrom(stored[0] as string);
    // The forwarded address is what gets hashed (keyed with the server secret).
    expect(first?.ip_hash).toBe(hashIp(ip, localSupabase().serviceRoleKey));
    expect(first?.ip_hash).not.toContain(ip);
  });
});
