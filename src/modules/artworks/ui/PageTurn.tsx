"use client";

import { useEffect, useRef } from "react";
import { parseTurn, turnOffset } from "../domain/page-turn";
import { TURN_KEY } from "./page-turn-storage";

/**
 * The design's page turn for previous/next: the arriving artwork fades in
 * while sliding 24px, 450ms. Render it first inside the page's `<article>`.
 * Nothing happens on a first visit, without Web Animations, or under reduced
 * motion.
 */
export function PageTurn() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(TURN_KEY);
      sessionStorage.removeItem(TURN_KEY);
    } catch {
      return;
    }
    const direction = parseTurn(raw, Date.now());
    const page = marker.current?.parentElement;
    if (!direction || !page || typeof page.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    page.animate(
      [
        { opacity: 0, transform: `translateX(${turnOffset(direction)}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: 450, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
    );
  }, []);

  return <span ref={marker} hidden data-testid="page-turn" />;
}
