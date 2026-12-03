import { describe, expect, it } from "vitest";
import { emptyCollectionForm, validateCollectionForm } from "./collection-form";

function form(patch: Record<string, unknown> = {}) {
  const base = emptyCollectionForm();
  return {
    ...base,
    ...patch,
    en: { ...base.en, name: "Misty Forest", ...(patch.en as object) },
    es: { ...base.es, ...(patch.es as object) },
  };
}

describe("validateCollectionForm", () => {
  it("accepts a name and derives the English slug from it", () => {
    const result = validateCollectionForm(form());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.translations.en.slug).toBe("misty-forest");
    expect(result.value.room).toBe("petrol");
    expect(result.value.coverArtworkId).toBeNull();
  });

  it("requires an English name", () => {
    const result = validateCollectionForm(form({ en: { name: "  " } }));
    expect(result).toEqual({ ok: false, errors: { "en.name": "required" } });
  });

  it("cleans a typed slug and rejects one with nothing usable left", () => {
    const cleaned = validateCollectionForm(
      form({ en: { slug: "Bosque de Niebla!" } }),
    );
    expect(cleaned.ok && cleaned.value.translations.en.slug).toBe(
      "bosque-de-niebla",
    );
    const bad = validateCollectionForm(form({ en: { slug: "¿¿??" } }));
    expect(bad).toEqual({ ok: false, errors: { "en.slug": "slugFormat" } });
  });

  it("gives Spanish its own slug from its name, or the English one when blank", () => {
    const own = validateCollectionForm(
      form({ es: { name: "Bosque de niebla" } }),
    );
    expect(own.ok && own.value.translations.es.slug).toBe("bosque-de-niebla");
    const shared = validateCollectionForm(form());
    expect(shared.ok && shared.value.translations.es.slug).toBe("misty-forest");
  });

  it("limits the lengths", () => {
    const result = validateCollectionForm(
      form({ en: { description: "x".repeat(601) } }),
    );
    expect(result).toEqual({
      ok: false,
      errors: { "en.description": "tooLong" },
    });
  });

  it("only accepts known rooms and uuid covers", () => {
    expect(validateCollectionForm(form({ room: "neon" }))).toEqual({
      ok: false,
      errors: { room: "invalid" },
    });
    expect(validateCollectionForm(form({ coverArtworkId: "nope" }))).toEqual({
      ok: false,
      errors: { coverArtworkId: "invalid" },
    });
    const id = "A0000000-0000-4000-8000-000000000014";
    const ok = validateCollectionForm(form({ coverArtworkId: id }));
    expect(ok.ok && ok.value.coverArtworkId).toBe(id.toLowerCase());
  });

  it("rejects anything that is not an object of strings", () => {
    expect(validateCollectionForm(null).ok).toBe(false);
    expect(validateCollectionForm({ ...form(), en: { name: 3 } }).ok).toBe(
      false,
    );
  });
});
