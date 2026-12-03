import { describe, expect, it } from "vitest";
import type { DbClient } from "@/shared/supabase/types";
import type { SettingsDraft } from "../domain/settings-form";
import { createSupabaseSettingsStore } from "./supabase-settings-store";

interface Call {
  table: string;
  op: string;
  rows: unknown;
  options: unknown;
}

function fakeDb(failOn?: string) {
  const calls: Call[] = [];
  const db = {
    from(table: string) {
      return {
        upsert(rows: unknown, options?: unknown) {
          calls.push({ table, op: "upsert", rows, options });
          return Promise.resolve({
            error: failOn === table ? new Error("boom") : null,
          });
        },
      };
    },
  } as unknown as DbClient;
  return { db, calls };
}

const DRAFT: SettingsDraft = {
  artistName: "DAKOLA",
  instagram: "@dakola",
  defaultLocale: "es",
  translations: {
    en: {
      tagline: "T-en",
      siteTitle: "S-en",
      siteDescription: "D-en",
      contactEmail: "hello@x.test",
    },
    es: {
      tagline: "T-es",
      siteTitle: "S-es",
      siteDescription: "D-es",
      contactEmail: "hola@x.test",
    },
  },
};

describe("createSupabaseSettingsStore", () => {
  it("upserts the settings singleton so a fresh database works", async () => {
    const { db, calls } = fakeDb();
    await createSupabaseSettingsStore(db).save(DRAFT);
    const settings = calls.find((c) => c.table === "settings");
    expect(settings?.op).toBe("upsert");
    expect(settings?.options).toEqual({ onConflict: "id" });
    expect(settings?.rows).toEqual({
      id: true,
      artist_name: "DAKOLA",
      instagram: "@dakola",
      default_locale: "es",
    });
  });

  it("upserts one translations row per language, only the form's columns", async () => {
    const { db, calls } = fakeDb();
    await createSupabaseSettingsStore(db).save(DRAFT);
    const translations = calls.find((c) => c.table === "settings_translations");
    expect(translations?.options).toEqual({ onConflict: "locale" });
    expect(translations?.rows).toEqual([
      {
        locale: "en",
        tagline: "T-en",
        site_title: "S-en",
        site_description: "D-en",
        contact_email: "hello@x.test",
      },
      {
        locale: "es",
        tagline: "T-es",
        site_title: "S-es",
        site_description: "D-es",
        contact_email: "hola@x.test",
      },
    ]);
  });

  it("writes the singleton before the translations and stops on an error", async () => {
    const { db, calls } = fakeDb("settings");
    await expect(createSupabaseSettingsStore(db).save(DRAFT)).rejects.toThrow(
      "boom",
    );
    expect(calls.map((c) => c.table)).toEqual(["settings"]);
  });
});
