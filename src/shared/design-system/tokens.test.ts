import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { cssVariables, spacing } from "./tokens";

/** Prettier may re-case hex and re-space values; compare modulo that. */
function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, "");
}

function parseTokensCss(): Record<string, string> {
  const css = readFileSync(resolve(import.meta.dirname, "tokens.css"), "utf8");
  const body = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const result: Record<string, string> = {};
  for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = m;
    if (name && value) result[name] = value.trim();
  }
  return result;
}

describe("tokens.css parity with tokens.ts", () => {
  const parsed = parseTokensCss();

  it("declares exactly the variables defined in TS", () => {
    expect(Object.keys(parsed).sort()).toEqual(
      Object.keys(cssVariables).sort(),
    );
  });

  it.each(Object.entries(cssVariables))("%s matches", (name, value) => {
    expect(normalize(parsed[name] ?? "")).toBe(normalize(value));
  });

  it("uses the 4/8/12/16/24/32/48/72/112/160 spacing scale", () => {
    expect([...spacing]).toEqual([4, 8, 12, 16, 24, 32, 48, 72, 112, 160]);
  });
});
