import type { Locale } from "@/shared/i18n/locale";
import type { ProjectType } from "./project-types";

export interface StoredMessageSummary {
  readonly id: string;
  readonly projectType: ProjectType;
  readonly locale: Locale;
}

/** Tells the artist a message arrived (email once a provider is chosen). */
export interface MessageNotifier {
  notify(message: StoredMessageSummary): Promise<void>;
}
