/**
 * Test setup (run by playwright.config.ts before the web server is built): the
 * seed has no downloads, because a seed row would point at a file that cannot
 * exist. This uploads small generated placeholder files for the seeded frog
 * artwork to the public `media` bucket and registers them as its three
 * downloads, so public and analytics tests have real, reachable files.
 * Idempotent. Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 */
const FROG = "a0000000-0000-4000-8000-000000000014";
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const PDF = Buffer.from(
  "%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 72 72]>>endobj\ntrailer<</Root 1 0 R/Size 4>>\n%%EOF\n",
);

const FILES = [
  ["phone", "downloads/the-frog-who-dressed-up-phone.png", "image/png", PNG],
  [
    "desktop",
    "downloads/the-frog-who-dressed-up-desktop.png",
    "image/png",
    PNG,
  ],
  [
    "print",
    "downloads/the-frog-who-dressed-up-print.pdf",
    "application/pdf",
    PDF,
  ],
];

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Supabase url and service-role key needed");
const auth = { apikey: key, Authorization: `Bearer ${key}` };

for (const [, path, type, body] of FILES) {
  const res = await fetch(`${url}/storage/v1/object/media/${path}`, {
    method: "POST",
    headers: { ...auth, "content-type": type, "x-upsert": "true" },
    body,
  });
  if (!res.ok)
    throw new Error(`upload ${path}: ${res.status} ${await res.text()}`);
}

const rows = FILES.map(([kind, path]) => ({
  artwork_id: FROG,
  kind,
  path,
  enabled: true,
}));
const res = await fetch(
  `${url}/rest/v1/downloads?on_conflict=artwork_id,kind`,
  {
    method: "POST",
    headers: {
      ...auth,
      "content-type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify(rows),
  },
);
if (!res.ok) throw new Error(`downloads: ${res.status} ${await res.text()}`);
