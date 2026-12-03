import { execFileSync, execSync } from "node:child_process";
import { join } from "node:path";

export interface LocalSupabase {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
}

let cached: LocalSupabase | undefined;

/**
 * Keys of the running local stack (`pnpm db:start`), from the environment when
 * set, otherwise from `supabase status`. `.env.local` is never read. The
 * service-role key is a local development key; it is only handed to the web
 * servers under test and to test setup/teardown, never to the browser.
 */
export function localSupabase(): LocalSupabase {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && anonKey && serviceRoleKey) {
    cached = { url, anonKey, serviceRoleKey };
    return cached;
  }
  const output = execSync("pnpm exec supabase status -o env", {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const values: Record<string, string> = {};
  for (const line of output.split(/\r?\n/)) {
    const match = /^([A-Z_]+)="?(.*?)"?$/.exec(line);
    if (match?.[1] && match[2] !== undefined) values[match[1]] = match[2];
  }
  if (!values.API_URL || !values.ANON_KEY || !values.SERVICE_ROLE_KEY) {
    throw new Error("Local Supabase is not running: run `pnpm db:start`.");
  }
  cached = {
    url: url ?? values.API_URL,
    anonKey: anonKey ?? values.ANON_KEY,
    serviceRoleKey: serviceRoleKey ?? values.SERVICE_ROLE_KEY,
  };
  return cached;
}

/** Environment for the web servers under test. */
export function webServerEnv(): Record<string, string> {
  const { url, anonKey, serviceRoleKey } = localSupabase();
  return {
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey,
    SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey,
  };
}

/**
 * Makes the seeded frog artwork's downloads real (generated placeholder files
 * in storage plus their rows). Runs once per Playwright run, from the config,
 * before the web server is built so the prerendered page already lists them.
 */
export function provisionFrogDownloads(): void {
  if (process.env.DAKOLA_FROG_DOWNLOADS === "ready") return;
  execFileSync(
    process.execPath,
    [join(__dirname, "provision-frog-downloads.mjs")],
    { env: { ...process.env, ...webServerEnv() }, stdio: "inherit" },
  );
  process.env.DAKOLA_FROG_DOWNLOADS = "ready";
}
