import type { SettingsRecord } from "./settings";

export interface SettingsRepository {
  get(): Promise<SettingsRecord | null>;
}
