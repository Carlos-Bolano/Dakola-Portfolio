"use client";

import { useEffect } from "react";
import { parseCssTime } from "@/shared/domain/css-time";

const SELECTOR = "[data-reveal]";
const FROM = { opacity: 0, transform: "scale(0.97)" };

function token(name: string, fallback: string): string {
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
    fallback
  );
}

/**
 * Reveals `[data-reveal]` elements once, as they scroll into view. The server
 * HTML marks nothing, so content is visible without JS. Elements that start
 * below the fold are held back and then revealed with the Web Animations API
 * only: it never writes attributes, classes or styles, so it cannot disagree
 * with what React hydrates. Nothing is held under reduced motion.
 */
export function ScrollReveal() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches || !("IntersectionObserver" in window)) return;

    const scale = parseFloat(token("--reveal-scale-from", "0.97"));
    const duration = parseCssTime(token("--duration-reveal", ""), 600);
    const easing = token("--ease-soft", "cubic-bezier(0.2, 0.7, 0.2, 1)");
    const stagger = parseCssTime(token("--stagger", ""), 100);
    const from = { ...FROM, transform: `scale(${scale})` };

    const holds = new Map<Element, Animation>();
    const seen = new WeakSet<Element>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const element = entry.target;
          const index =
            Number(getComputedStyle(element).getPropertyValue("--i")) || 0;
          holds.get(element)?.cancel();
          holds.delete(element);
          element.animate([from, { opacity: 1, transform: "none" }], {
            duration,
            easing,
            delay: index * stagger,
            fill: "backwards",
          });
          observer.unobserve(element);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
    );

    const track = (element: Element) => {
      if (seen.has(element)) return;
      seen.add(element);
      // Already on screen, or scrolled past: nothing to reveal.
      if (element.getBoundingClientRect().top < window.innerHeight) return;
      holds.set(
        element,
        element.animate([from], { duration: 1, fill: "forwards" }),
      );
      observer.observe(element);
    };

    const scan = (root: ParentNode) => {
      if (root instanceof Element && root.matches(SELECTOR)) track(root);
      root.querySelectorAll(SELECTOR).forEach(track);
    };

    scan(document);
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) scan(node);
        });
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
      holds.forEach((hold) => hold.cancel());
    };
  }, []);

  return null;
}
