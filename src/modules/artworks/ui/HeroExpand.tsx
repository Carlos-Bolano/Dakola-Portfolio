"use client";

import { useEffect, useRef } from "react";
import { parseCssTime } from "@/shared/domain/css-time";
import { flipFrom, parseExpand } from "../domain/hero-expand";
import { EXPAND_KEY } from "./expand-storage";

function token(name: string, fallback: string): string {
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
    fallback
  );
}

/**
 * The collection-to-artwork expansion: the hero picture grows from the plate
 * that was clicked (FLIP, Web Animations), with the page-turn timing and
 * easing tokens. Render it inside the hero box, next to the picture. Nothing
 * happens on a direct visit, without Web Animations, or under reduced motion.
 */
export function HeroExpand({ artworkId }: { artworkId: string }) {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(EXPAND_KEY);
      sessionStorage.removeItem(EXPAND_KEY);
    } catch {
      return;
    }
    const from = parseExpand(raw, artworkId, Date.now());
    const hero = marker.current?.parentElement?.querySelector("[data-art]");
    if (!from || !hero || typeof hero.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = hero.getBoundingClientRect();
    if (to.width <= 0 || to.height <= 0) return;
    const { dx, dy, sx, sy } = flipFrom(from, to);
    hero.animate(
      [
        {
          transformOrigin: "top left",
          transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
        },
        { transformOrigin: "top left", transform: "none" },
      ],
      {
        duration: parseCssTime(token("--duration-page", ""), 450),
        easing: token("--ease-soft", "cubic-bezier(0.2, 0.7, 0.2, 1)"),
      },
    );
  }, [artworkId]);

  return <span ref={marker} hidden />;
}
