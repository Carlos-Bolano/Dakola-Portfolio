"use client";

import { useEffect } from "react";

/**
 * Counts one view of an artwork. The page itself is static and cached, so the
 * count is sent after mount to a tiny route handler (never during render).
 * Renders nothing. The server de-duplicates per session per day and ignores
 * bots, so a reload or a dev double-mount is harmless.
 */
export function ViewBeacon({ artworkId }: { artworkId: string }) {
  useEffect(() => {
    const body = JSON.stringify({ artworkId });
    try {
      if (
        typeof navigator.sendBeacon === "function" &&
        navigator.sendBeacon(
          "/api/events",
          new Blob([body], { type: "application/json" }),
        )
      ) {
        return;
      }
    } catch {
      // Fall through to fetch.
    }
    fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {
      // A lost view is not worth bothering the visitor with.
    });
  }, [artworkId]);

  return null;
}
