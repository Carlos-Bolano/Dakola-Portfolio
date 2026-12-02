import type { CSSProperties, ReactNode } from "react";
import { type Room, roomVariables } from "../rooms";
import styles from "./RoomProvider.module.css";

export interface RoomProviderProps {
  /** Omit for the base cream/ink theme. */
  room?: Room;
  children: ReactNode;
  className?: string;
}

/**
 * Sets `--room-bg` / `--room-fg` from the typed room map and washes
 * background and text color over 400ms when the room changes.
 */
export function RoomProvider({ room, children, className }: RoomProviderProps) {
  return (
    <div
      className={[styles.room, className].filter(Boolean).join(" ")}
      style={roomVariables(room) as CSSProperties}
      data-room={room ?? "base"}
    >
      {children}
    </div>
  );
}
