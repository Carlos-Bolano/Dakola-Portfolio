import type { Locale } from "@/shared/i18n/locale";
import type { ProjectType } from "./project-types";

export interface NewMessage {
  readonly name: string;
  readonly email: string;
  readonly projectType: ProjectType;
  readonly message: string;
  /** Language of the page the visitor wrote from. */
  readonly locale: Locale;
  /** Keyed hash of the sender IP; never the address itself. */
  readonly ipHash: string | null;
}

export interface MessageRepository {
  save(message: NewMessage): Promise<{ id: string }>;
  /** Messages stored from this hashed IP since the given instant. */
  countRecentFrom(ipHash: string, since: Date): Promise<number>;
}
