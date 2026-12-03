import type {
  MessageNotifier,
  StoredMessageSummary,
} from "../domain/message-notifier";

/**
 * Stand-in notifier: writes one server log line with the message id and
 * metadata only (no name, email or text). Swap in an email adapter (e.g.
 * Resend) behind the same port once a provider is chosen.
 */
export function createLogNotifier(
  log: (line: string) => void = console.info,
): MessageNotifier {
  return {
    async notify(message: StoredMessageSummary) {
      log(
        `[contact] new message ${message.id} (${message.projectType}, ${message.locale})`,
      );
    },
  };
}
