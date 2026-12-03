import { colors } from "./tokens";

/** Room tokens: each artwork and collection stores exactly one. */
export const ROOMS = [
  "petrol",
  "mustard",
  "burnt-orange",
  "sage",
  "dusty-sky",
  "plum",
  "deep-moss",
] as const;

export type Room = (typeof ROOMS)[number];

export interface Theme {
  readonly bg: string;
  readonly fg: string;
}

/**
 * Text color is always derived from this map, never chosen by hand.
 * Plain Moss is for artwork blocks only; text-bearing rooms use Deep Moss.
 */
export const ROOM_THEME: Readonly<Record<Room, Theme>> = {
  petrol: { bg: colors.petrol, fg: colors.cream },
  mustard: { bg: colors.mustard, fg: colors.ink },
  "burnt-orange": { bg: colors.burntOrange, fg: colors.inkDeep },
  sage: { bg: colors.sage, fg: colors.ink },
  "dusty-sky": { bg: colors.dustySky, fg: colors.ink },
  plum: { bg: colors.plum, fg: colors.cream },
  "deep-moss": { bg: colors.deepMoss, fg: colors.cream },
};

export const BASE_THEME: Theme = { bg: colors.cream, fg: colors.ink };

/** Flat block color for artwork placeholders (Moss is allowed here). */
export const ROOM_BLOCK_COLOR: Readonly<Record<Room, string>> = {
  ...Object.fromEntries(ROOMS.map((r) => [r, ROOM_THEME[r].bg])),
  "deep-moss": colors.moss,
} as Record<Room, string>;

export function roomVariables(room: Room | undefined): {
  "--room-bg": string;
  "--room-fg": string;
} {
  const theme = room ? ROOM_THEME[room] : BASE_THEME;
  return { "--room-bg": theme.bg, "--room-fg": theme.fg };
}

/**
 * Contrasting room used for artwork blocks that sit on a page of the given
 * room (the hero, crops, previews), so they never melt into the background.
 */
const ROOM_MATE: Readonly<Record<Room, Room>> = {
  mustard: "petrol",
  "burnt-orange": "plum",
  "dusty-sky": "petrol",
  petrol: "mustard",
  plum: "mustard",
  sage: "deep-moss",
  "deep-moss": "sage",
};

export function mateRoom(room: Room): Room {
  return ROOM_MATE[room];
}
