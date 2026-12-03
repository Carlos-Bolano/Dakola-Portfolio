"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./CustomCursor.module.css";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

/** Decorative pointer follower; renders nothing on touch or coarse pointers. */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia(FINE_POINTER);
    const sync = () => setEnabled(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const transform = `translate(${event.clientX}px, ${event.clientY}px)`;
      if (dot.current) {
        dot.current.style.transform = transform;
        const over =
          event.target instanceof Element && event.target.closest("[data-art]");
        if (over) dot.current.dataset.over = "art";
        else delete dot.current.dataset.over;
      }
      if (trail.current) trail.current.style.transform = transform;
      root.current?.classList.add(styles.visible!);
    };
    const hide = () => root.current?.classList.remove(styles.visible!);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", hide);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div ref={root} aria-hidden="true" data-testid="custom-cursor">
      <div ref={trail} className={styles.trail} data-testid="cursor-trail" />
      <div ref={dot} className={styles.dot} data-testid="cursor-dot" />
    </div>
  );
}
