import { describe, expect, it } from "vitest";
import { contrastRatio } from "@/shared/design-system/contrast";
import { ROOM_THEME, ROOMS } from "@/shared/design-system/rooms";
import { selectableRooms } from "./room-options";

describe("selectableRooms", () => {
  it("offers only rooms whose text and background meet WCAG AA", () => {
    const rooms = selectableRooms();
    expect(rooms.length).toBeGreaterThan(0);
    for (const room of rooms) {
      const { bg, fg } = ROOM_THEME[room];
      expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps every room of the design system in its canonical order", () => {
    expect(selectableRooms()).toEqual([...ROOMS]);
  });
});
