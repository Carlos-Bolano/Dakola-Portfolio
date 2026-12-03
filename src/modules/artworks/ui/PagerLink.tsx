"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { serializeTurn, type TurnDirection } from "../domain/page-turn";
import { TURN_KEY } from "./page-turn-storage";

/** A previous/next link that tells the next page which way it was turned. */
export function PagerLink({
  direction,
  onClick,
  ...props
}: ComponentProps<typeof Link> & { direction: TurnDirection }) {
  return (
    <Link
      {...props}
      onClick={(event) => {
        try {
          sessionStorage.setItem(
            TURN_KEY,
            serializeTurn(direction, Date.now()),
          );
        } catch {
          // Storage can be blocked; the page then simply does not turn.
        }
        onClick?.(event);
      }}
    />
  );
}
