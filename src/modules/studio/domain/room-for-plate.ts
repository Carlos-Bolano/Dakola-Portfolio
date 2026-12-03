import { ROOMS, type Room } from "@/shared/design-system/rooms";

/**
 * The room color a new artwork starts with. The editor has no room field (the
 * design does not show one), so rooms rotate with the plate number.
 */
export function roomForPlate(plateNo: number): Room {
  const index = Number.isInteger(plateNo) ? plateNo - 1 : 0;
  const wrapped = ((index % ROOMS.length) + ROOMS.length) % ROOMS.length;
  return ROOMS[wrapped] as Room;
}
