import { describe, expect, it } from "vitest";
import type { MessageNotifier } from "../domain/message-notifier";
import type {
  MessageRepository,
  NewMessage,
} from "../domain/message-repository";
import { MAX_MESSAGES_PER_WINDOW } from "../domain/rate-limit";
import { MIN_FILL_MS } from "../domain/spam";
import {
  createSendContactMessage,
  type ContactSubmission,
} from "./send-contact-message";

const NOW = new Date("2026-12-03T12:00:00.000Z");

function setup(
  options: { recentCount?: number; notifierFails?: boolean } = {},
) {
  const saved: NewMessage[] = [];
  const countCalls: { ipHash: string; since: Date }[] = [];
  const notified: string[] = [];
  const errors: unknown[] = [];

  const repository: MessageRepository = {
    async save(message) {
      saved.push(message);
      return { id: `id-${saved.length}` };
    },
    async countRecentFrom(ipHash, since) {
      countCalls.push({ ipHash, since });
      return options.recentCount ?? 0;
    },
  };
  const notifier: MessageNotifier = {
    async notify(message) {
      if (options.notifierFails) throw new Error("smtp down");
      notified.push(message.id);
    },
  };
  const send = createSendContactMessage({
    repository,
    notifier,
    now: () => NOW,
    onNotifyError: (error) => errors.push(error),
  });
  return { send, saved, countCalls, notified, errors };
}

const base: ContactSubmission = {
  name: "Ana",
  email: "ana@example.com",
  projectType: "editorial",
  message: "Hello",
  locale: "es",
  honeypot: "",
  fillMs: MIN_FILL_MS + 1000,
  ipHash: "hash-1",
};

describe("sendContactMessage", () => {
  it("stores a valid message, notifies and reports success", async () => {
    const { send, saved, notified } = setup();
    const result = await send(base);
    expect(result).toEqual({ status: "sent" });
    expect(saved).toEqual([
      {
        name: "Ana",
        email: "ana@example.com",
        projectType: "editorial",
        message: "Hello",
        locale: "es",
        ipHash: "hash-1",
      },
    ]);
    expect(notified).toEqual(["id-1"]);
  });

  it("returns field errors and stores nothing for invalid input", async () => {
    const { send, saved, countCalls } = setup();
    const result = await send({ ...base, name: "", email: "nope" });
    expect(result).toEqual({
      status: "invalid",
      errors: { name: "required", email: "invalid" },
    });
    expect(saved).toEqual([]);
    expect(countCalls).toEqual([]);
  });

  it("validates before judging spam, so an empty form is never faked as sent", async () => {
    const { send } = setup();
    const result = await send({ ...base, message: "", honeypot: "x" });
    expect(result.status).toBe("invalid");
  });

  it("silently accepts a filled honeypot without storing or notifying", async () => {
    const { send, saved, notified } = setup();
    const result = await send({ ...base, honeypot: "http://spam" });
    expect(result).toEqual({ status: "sent" });
    expect(saved).toEqual([]);
    expect(notified).toEqual([]);
  });

  it("asks the sender to retry when the form was sent too fast", async () => {
    const { send, saved } = setup();
    const result = await send({ ...base, fillMs: 100 });
    expect(result).toEqual({ status: "too-fast" });
    expect(saved).toEqual([]);
  });

  it("rate limits by hashed IP over the last hour", async () => {
    const { send, saved, countCalls } = setup({
      recentCount: MAX_MESSAGES_PER_WINDOW,
    });
    const result = await send(base);
    expect(result).toEqual({ status: "rate-limited" });
    expect(saved).toEqual([]);
    expect(countCalls).toEqual([
      {
        ipHash: "hash-1",
        since: new Date(NOW.getTime() - 60 * 60 * 1000),
      },
    ]);
  });

  it("allows a sender under the limit", async () => {
    const { send, saved } = setup({ recentCount: MAX_MESSAGES_PER_WINDOW - 1 });
    expect((await send(base)).status).toBe("sent");
    expect(saved).toHaveLength(1);
  });

  it("skips the rate limit when there is no IP to hash", async () => {
    const { send, saved, countCalls } = setup({ recentCount: 999 });
    const result = await send({ ...base, ipHash: null });
    expect(result).toEqual({ status: "sent" });
    expect(countCalls).toEqual([]);
    expect(saved[0]?.ipHash).toBeNull();
  });

  it("keeps the stored message when the notification fails", async () => {
    const { send, saved, errors } = setup({ notifierFails: true });
    const result = await send(base);
    expect(result).toEqual({ status: "sent" });
    expect(saved).toHaveLength(1);
    expect(errors).toHaveLength(1);
  });
});
