import { describe, expect, it } from "vitest";
import { inspirationItems, storyParagraphs } from "./text-blocks";

describe("storyParagraphs", () => {
  it("splits on blank lines and trims", () => {
    expect(storyParagraphs("One.\n\n  Two.  \r\n\r\nThree.")).toEqual([
      "One.",
      "Two.",
      "Three.",
    ]);
  });

  it("keeps single line breaks inside a paragraph", () => {
    expect(storyParagraphs("a\nb")).toEqual(["a\nb"]);
  });

  it("returns no paragraphs for blank text", () => {
    expect(storyParagraphs(" \n\n ")).toEqual([]);
  });
});

describe("inspirationItems", () => {
  it("returns one item per non-blank line", () => {
    expect(inspirationItems("A bow tie.\n\n  Rain. \nParty")).toEqual([
      "A bow tie.",
      "Rain.",
      "Party",
    ]);
  });

  it("returns no items for blank text", () => {
    expect(inspirationItems("")).toEqual([]);
  });
});
