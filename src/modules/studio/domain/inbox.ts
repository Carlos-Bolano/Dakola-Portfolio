import type { Locale } from "@/shared/i18n/locale";

/** A stored contact message, as the repository reads it. */
export interface MessageSource {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  /** Language-neutral topic code (`editorial`, ...) or free text; may be empty. */
  readonly projectType: string;
  readonly message: string;
  readonly readAt: string | null;
  readonly createdAt: string;
}

/** One inbox entry, ready to render. */
export interface InboxItem {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  /** Label for the topic, or null when the sender chose none. */
  readonly topic: string | null;
  readonly message: string;
  readonly unread: boolean;
  /** ISO time, for the `<time>` element. */
  readonly sentAt: string;
  readonly dateLabel: string;
}

const DATE_LOCALE: Record<Locale, string> = { en: "en-US", es: "es-MX" };

/** A calendar date in the studio language (UTC, so server and tests agree). */
export function formatMessageDate(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

export function unreadCount(
  rows: readonly { readonly readAt: string | null }[],
) {
  return rows.filter((row) => row.readAt === null).length;
}

/** Newest first, with unread state, the topic label and a localized date. */
export function toInboxItems(
  rows: readonly MessageSource[],
  options: { locale: Locale; topics: Readonly<Record<string, string>> },
): InboxItem[] {
  return [...rows]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .map((row) => {
      const code = row.projectType.trim();
      return {
        id: row.id,
        name: row.name,
        email: row.email,
        topic: code === "" ? null : (options.topics[code] ?? code),
        message: row.message,
        unread: row.readAt === null,
        sentAt: row.createdAt,
        dateLabel: formatMessageDate(row.createdAt, options.locale),
      };
    });
}
