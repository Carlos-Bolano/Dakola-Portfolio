import type { Locale } from "@/shared/i18n/locale";
import type { MessageNotifier } from "../domain/message-notifier";
import type { MessageRepository } from "../domain/message-repository";
import { isRateLimited, rateLimitWindowStart } from "../domain/rate-limit";
import { detectSpam } from "../domain/spam";
import { validateContactInput, type ContactErrors } from "../domain/validation";

export interface ContactSubmission {
  readonly name: string;
  readonly email: string;
  readonly projectType: string;
  readonly message: string;
  readonly locale: Locale;
  readonly honeypot: string;
  readonly fillMs: number | null;
  readonly ipHash: string | null;
}

export type SendContactResult =
  | { readonly status: "sent" }
  | { readonly status: "invalid"; readonly errors: ContactErrors }
  | { readonly status: "too-fast" }
  | { readonly status: "rate-limited" };

export interface SendContactDeps {
  readonly repository: MessageRepository;
  readonly notifier: MessageNotifier;
  readonly now: () => Date;
  /** Notification problems never fail the send; the message is already stored. */
  readonly onNotifyError: (error: unknown) => void;
}

/**
 * Validate, screen for spam, rate limit, store, then notify.
 *
 * A filled honeypot reports "sent" without storing so bots learn nothing; a
 * form sent too fast asks the visitor to retry so a real person is never
 * silently dropped.
 */
export function createSendContactMessage(deps: SendContactDeps) {
  return async function sendContactMessage(
    submission: ContactSubmission,
  ): Promise<SendContactResult> {
    const validation = validateContactInput(submission);
    if (!validation.ok) return { status: "invalid", errors: validation.errors };

    const spam = detectSpam({
      honeypot: submission.honeypot,
      fillMs: submission.fillMs,
    });
    if (spam === "honeypot") return { status: "sent" };
    if (spam === "too-fast") return { status: "too-fast" };

    if (submission.ipHash) {
      const recent = await deps.repository.countRecentFrom(
        submission.ipHash,
        rateLimitWindowStart(deps.now()),
      );
      if (isRateLimited(recent)) return { status: "rate-limited" };
    }

    const { id } = await deps.repository.save({
      ...validation.value,
      locale: submission.locale,
      ipHash: submission.ipHash,
    });

    try {
      await deps.notifier.notify({
        id,
        projectType: validation.value.projectType,
        locale: submission.locale,
      });
    } catch (error) {
      deps.onNotifyError(error);
    }
    return { status: "sent" };
  };
}
