// Minimal Supabase (PostgREST) client for the two tables the site writes to:
// `bookings` and `pageviews` (schema: supabase/migrations/).
//
// Plain fetch, no SDK: the site only ever inserts a row or flips one flag, and
// this keeps the server bundle small. Uses the SECRET key, so it is server-only.
// Row Level Security is on for both tables with no policies, which means the
// public (anon) key can do nothing; only this server can read or write.

import { bindings } from "./bindings.server";

type Db = {
  insert: (table: string, row: Record<string, unknown>) => Promise<void>;
  update: (
    table: string,
    match: Record<string, string>,
    patch: Record<string, unknown>,
  ) => Promise<void>;
};

/** Returns null when Supabase is not configured. */
export function db(): Db | null {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = bindings();
  if (!url || !key) return null;

  const base = `${url.replace(/\/+$/, "")}/rest/v1`;
  // New-style keys (sb_secret_…) are not JWTs and go in `apikey` only; legacy
  // service_role JWTs also need the Authorization header.
  const headers: Record<string, string> = {
    apikey: key,
    "Content-Type": "application/json",
    Prefer: "return=minimal",
  };
  if (!key.startsWith("sb_")) headers.Authorization = `Bearer ${key}`;

  const check = async (res: Response, what: string) => {
    if (!res.ok) throw new Error(`Supabase ${what} failed: ${res.status} ${await res.text()}`);
  };

  return {
    async insert(table, row) {
      const res = await fetch(`${base}/${table}`, {
        method: "POST",
        headers,
        body: JSON.stringify(row),
      });
      await check(res, `insert into ${table}`);
    },
    async update(table, match, patch) {
      const q = new URLSearchParams(
        Object.entries(match).map(([k, v]) => [k, `eq.${v}`]),
      ).toString();
      const res = await fetch(`${base}/${table}?${q}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify(patch),
      });
      await check(res, `update ${table}`);
    },
  };
}
