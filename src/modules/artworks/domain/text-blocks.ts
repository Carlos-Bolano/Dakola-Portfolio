/** Story paragraphs: blocks separated by blank lines. */
export function storyParagraphs(text: string): string[] {
  return text
    .split(/\r?\n[ \t]*\r?\n/)
    .map((p) => p.trim())
    .filter((p) => p !== "");
}

/** Inspiration items: one "little thing" per non-blank line. */
export function inspirationItems(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}
