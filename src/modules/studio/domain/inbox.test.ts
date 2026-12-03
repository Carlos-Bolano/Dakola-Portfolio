import { describe, expect, it } from "vitest";
import {
  formatMessageDate,
  toInboxItems,
  unreadCount,
  type MessageSource,
} from "./inbox";

function row(patch: Partial<MessageSource> = {}): MessageSource {
  return {
    id: "m1",
    name: "Ana",
    email: "ana@example.com",
    projectType: "editorial",
    message: "Hello",
    readAt: null,
    createdAt: "2026-12-02T10:00:00.000Z",
    ...patch,
  };
}

const TOPICS = { editorial: "Editorial", unsure: "Not sure yet" };

describe("formatMessageDate", () => {
  it("uses the studio language", () => {
    expect(formatMessageDate("2026-12-02T10:00:00.000Z", "en")).toBe(
      "Dec 2, 2026",
    );
    expect(formatMessageDate("2026-12-02T10:00:00.000Z", "es")).toMatch(
      /^2 dic\.? 2026$/,
    );
  });

  it("returns an empty string for an invalid date", () => {
    expect(formatMessageDate("nope", "en")).toBe("");
  });
});

describe("unreadCount", () => {
  it("counts rows without a read time", () => {
    expect(
      unreadCount([
        row(),
        row({ id: "m2", readAt: "2026-12-03T00:00:00.000Z" }),
        row({ id: "m3" }),
      ]),
    ).toBe(2);
  });
});

describe("toInboxItems", () => {
  it("lists newest first with unread state, topic label and date", () => {
    const items = toInboxItems(
      [
        row({ id: "old", createdAt: "2026-11-01T10:00:00.000Z" }),
        row({
          id: "new",
          createdAt: "2026-12-02T10:00:00.000Z",
          readAt: "2026-12-02T11:00:00.000Z",
          projectType: "",
        }),
      ],
      { locale: "en", topics: TOPICS },
    );
    expect(items.map((i) => i.id)).toEqual(["new", "old"]);
    expect(items[0]).toMatchObject({ unread: false, topic: null });
    expect(items[1]).toMatchObject({
      unread: true,
      topic: "Editorial",
      dateLabel: "Nov 1, 2026",
    });
  });

  it("shows an unknown topic code as written", () => {
    const [item] = toInboxItems([row({ projectType: "mural" })], {
      locale: "en",
      topics: TOPICS,
    });
    expect(item?.topic).toBe("mural");
  });
});
