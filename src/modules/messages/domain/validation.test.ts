import { describe, expect, it } from "vitest";
import { MESSAGE_LIMITS, validateContactInput } from "./validation";

const valid = {
  name: "Ana",
  email: "ana@example.com",
  projectType: "editorial",
  message: "Hello there",
};

describe("validateContactInput", () => {
  it("accepts a complete message and trims the text fields", () => {
    const result = validateContactInput({
      name: "  Ana  ",
      email: " ana@example.com ",
      projectType: "character",
      message: "  Hello there \n",
    });
    expect(result).toEqual({
      ok: true,
      value: {
        name: "Ana",
        email: "ana@example.com",
        projectType: "character",
        message: "Hello there",
      },
    });
  });

  it("requires a name, an email and a message", () => {
    const result = validateContactInput({
      name: "  ",
      email: "",
      projectType: "editorial",
      message: "\n",
    });
    expect(result).toEqual({
      ok: false,
      errors: { name: "required", email: "required", message: "required" },
    });
  });

  it("rejects malformed emails", () => {
    for (const email of [
      "ana",
      "ana@",
      "@example.com",
      "a b@example.com",
      "ana@example",
    ]) {
      const result = validateContactInput({ ...valid, email });
      expect(result, email).toEqual({
        ok: false,
        errors: { email: "invalid" },
      });
    }
  });

  it("accepts plus-addressing and subdomains", () => {
    const result = validateContactInput({
      ...valid,
      email: "ana+art@mail.example.co.uk",
    });
    expect(result.ok).toBe(true);
  });

  it("enforces maximum lengths", () => {
    expect(
      validateContactInput({
        ...valid,
        name: "n".repeat(MESSAGE_LIMITS.name + 1),
      }),
    ).toEqual({ ok: false, errors: { name: "too-long" } });
    expect(
      validateContactInput({
        ...valid,
        email: `${"a".repeat(MESSAGE_LIMITS.email)}@example.com`,
      }),
    ).toEqual({ ok: false, errors: { email: "too-long" } });
    expect(
      validateContactInput({
        ...valid,
        message: "m".repeat(MESSAGE_LIMITS.message + 1),
      }),
    ).toEqual({ ok: false, errors: { message: "too-long" } });
    expect(
      validateContactInput({
        ...valid,
        message: "m".repeat(MESSAGE_LIMITS.message),
      }).ok,
    ).toBe(true);
  });

  it("only allows the known project types", () => {
    for (const projectType of [
      "editorial",
      "character",
      "commission",
      "collaboration",
      "unsure",
    ]) {
      expect(validateContactInput({ ...valid, projectType }).ok).toBe(true);
    }
    expect(validateContactInput({ ...valid, projectType: "hacking" })).toEqual({
      ok: false,
      errors: { projectType: "invalid" },
    });
    expect(validateContactInput({ ...valid, projectType: "" })).toEqual({
      ok: false,
      errors: { projectType: "invalid" },
    });
  });
});
