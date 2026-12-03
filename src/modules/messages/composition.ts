import "server-only";
import {
  createServiceSupabase,
  getServiceRoleKey,
} from "@/shared/supabase/service";
import { createSendContactMessage } from "./application/send-contact-message";
import { hashIp } from "./infrastructure/ip-hash";
import { createLogNotifier } from "./infrastructure/log-notifier";
import { createSupabaseMessageRepository } from "./infrastructure/supabase-message-repository";

/**
 * Composition root for the contact form: the one place that picks adapters.
 * To send real email, replace `createLogNotifier()` with an adapter for the
 * chosen provider (e.g. Resend) implementing `MessageNotifier`.
 */
export function composeContactMessages() {
  const key = getServiceRoleKey();
  return {
    sendContactMessage: createSendContactMessage({
      repository: createSupabaseMessageRepository(createServiceSupabase()),
      notifier: createLogNotifier(),
      now: () => new Date(),
      onNotifyError: (error) =>
        console.error(
          "[contact] notification failed",
          error instanceof Error ? error.message : "unknown error",
        ),
    }),
    /** IPs are only ever stored as a keyed hash. */
    hashIp: (ip: string) => hashIp(ip, key),
  };
}
