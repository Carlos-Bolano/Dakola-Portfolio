import { describe, expect, it } from "vitest";
import type { DbClient } from "@/shared/supabase/types";
import { createSupabaseSettingsRepository } from "./supabase-settings-repository";

function fakeDb(settings: unknown, translations: unknown[]) {
  return {
    from(table: string) {
      if (table === "settings") {
        return {
          select: () => ({
            maybeSingle: () => Promise.resolve({ data: settings, error: null }),
          }),
        };
      }
      return {
        select: () => Promise.resolve({ data: translations, error: null }),
      };
    },
  } as unknown as DbClient;
}

describe("settings repository on a fresh database", () => {
  it("returns null when no settings row exists", async () => {
    const repo = createSupabaseSettingsRepository(fakeDb(null, []));
    expect(await repo.get()).toBeNull();
  });

  it("returns empty translations when only the singleton exists", async () => {
    const repo = createSupabaseSettingsRepository(
      fakeDb(
        {
          artist_name: "DAKOLA",
          email: null,
          instagram: null,
          default_locale: "en",
        },
        [],
      ),
    );
    const record = await repo.get();
    expect(record?.settings.artistName).toBe("DAKOLA");
    expect(record?.translations).toEqual({});
  });
});
