import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("supabase/seed.sql", () => {
  it("inserts no downloads: a row would point at a file a seed cannot create", () => {
    const seed = readFileSync(
      resolve(import.meta.dirname, "../../supabase/seed.sql"),
      "utf8",
    ).replace(/^--.*$/gm, "");
    expect(seed).not.toMatch(/insert\s+into\s+public\.downloads/i);
  });
});
