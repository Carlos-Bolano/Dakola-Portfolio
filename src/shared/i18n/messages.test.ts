import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import es from "../../../messages/es.json";

function keyPaths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keyPaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("messages", () => {
  it("has identical key sets in en.json and es.json", () => {
    expect(keyPaths(es).sort()).toEqual(keyPaths(en).sort());
  });

  it("has no empty strings", () => {
    for (const messages of [en, es]) {
      const values = JSON.stringify(messages).match(/:\s*""/g);
      expect(values).toBeNull();
    }
  });
});
