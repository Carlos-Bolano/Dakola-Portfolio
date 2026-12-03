import { describe, expect, it } from "vitest";
import { ROOMS } from "@/shared/design-system/rooms";
import { roomForPlate } from "./room-for-plate";

describe("roomForPlate", () => {
  it("walks through the rooms in order, one per plate", () => {
    expect(roomForPlate(1)).toBe(ROOMS[0]);
    expect(roomForPlate(2)).toBe(ROOMS[1]);
    expect(roomForPlate(ROOMS.length)).toBe(ROOMS[ROOMS.length - 1]);
  });

  it("wraps around after the last room", () => {
    expect(roomForPlate(ROOMS.length + 1)).toBe(ROOMS[0]);
  });

  it("always returns a room, even for odd numbers", () => {
    for (const n of [0, -3, 1.5]) expect(ROOMS).toContain(roomForPlate(n));
  });
});
