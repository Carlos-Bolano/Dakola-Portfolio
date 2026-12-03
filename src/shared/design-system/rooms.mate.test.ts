import { describe, expect, it } from "vitest";
import { ROOMS, mateRoom } from "./rooms";

describe("mateRoom", () => {
  it.each(ROOMS)(
    "gives %s a different room as its contrasting mate",
    (room) => {
      expect(ROOMS).toContain(mateRoom(room));
      expect(mateRoom(room)).not.toBe(room);
    },
  );

  it("follows the design pairings", () => {
    expect(mateRoom("mustard")).toBe("petrol");
    expect(mateRoom("burnt-orange")).toBe("plum");
    expect(mateRoom("dusty-sky")).toBe("petrol");
    expect(mateRoom("petrol")).toBe("mustard");
    expect(mateRoom("plum")).toBe("mustard");
    expect(mateRoom("sage")).toBe("deep-moss");
    expect(mateRoom("deep-moss")).toBe("sage");
  });
});
