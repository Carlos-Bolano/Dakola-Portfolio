import { contrastRatio } from "@/shared/design-system/contrast";
import { ROOM_THEME, ROOMS, type Room } from "@/shared/design-system/rooms";

const AA_NORMAL_TEXT = 4.5;

/**
 * Rooms the artist can pick for a collection or sketch: only those whose text
 * and background pass WCAG AA (the same bar `rooms.contrast.test.ts` enforces),
 * so a chosen color can never make a public page unreadable.
 */
export function selectableRooms(): Room[] {
  return ROOMS.filter((room) => {
    const { bg, fg } = ROOM_THEME[room];
    return contrastRatio(fg, bg) >= AA_NORMAL_TEXT;
  });
}
