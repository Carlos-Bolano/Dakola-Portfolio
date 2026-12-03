"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { serializeExpand } from "../domain/hero-expand";
import { EXPAND_KEY } from "./expand-storage";

/** A plate link that remembers where its picture was, for the page to grow from. */
export function PlateLink({
  artworkId,
  onClick,
  ...props
}: ComponentProps<typeof Link> & { artworkId: string }) {
  return (
    <Link
      {...props}
      onClick={(event) => {
        try {
          const art = event.currentTarget.querySelector("[data-art]");
          const box = art?.getBoundingClientRect();
          if (box) {
            sessionStorage.setItem(
              EXPAND_KEY,
              serializeExpand(artworkId, box, Date.now()),
            );
          }
        } catch {
          // Storage can be blocked; the page then simply does not expand.
        }
        onClick?.(event);
      }}
    />
  );
}
