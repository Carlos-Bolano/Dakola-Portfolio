import { describe, expect, it } from "vitest";
import en from "./en.json";
import es from "./es.json";
import { fill } from "./index";

function keyPaths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keyPaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "").sort();
}

function leaves(value: unknown, prefix = ""): [string, string][] {
  if (typeof value === "string") return [[prefix, value]];
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, child]) =>
    leaves(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("studio messages", () => {
  it("has identical key sets in en.json and es.json", () => {
    expect(keyPaths(es).sort()).toEqual(keyPaths(en).sort());
  });

  it("uses the same placeholders in both languages", () => {
    const spanish = new Map(leaves(es));
    for (const [key, text] of leaves(en)) {
      expect(placeholders(spanish.get(key) ?? "")).toEqual(placeholders(text));
    }
  });

  it("has no empty strings except decorative alt text", () => {
    for (const messages of [en, es]) {
      const empty = leaves(messages)
        .filter(([, text]) => text.trim() === "")
        .map(([key]) => key);
      expect(empty).toEqual(["artworks.thumbnailAlt"]);
    }
  });
});

describe("fill", () => {
  it("replaces named placeholders", () => {
    expect(fill("Delete “{title}”?", { title: "Frog" })).toBe("Delete “Frog”?");
  });
});
