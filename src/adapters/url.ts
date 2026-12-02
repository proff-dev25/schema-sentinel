/**
 * Hosted-provider connection string helpers (Neon, Supabase, PlanetScale, Atlas, …).
 */

export function isConnectionUrl(value: string): boolean {
  return /^(mysql2?|postgres(ql)?|mongodb(\+srv)?):\/\//i.test(value.trim());
}

/** Strip params node drivers mishandle; keep sslmode for hosted Postgres. */
export function normalizePostgresUrl(url: string): string {
  const trimmed = url.trim();
  try {
    const u = new URL(trimmed);
    // Neon often appends channel_binding=require — node-pg does not implement it.
    u.searchParams.delete('channel_binding');
    // Prefer postgresql:// (both work; keep as-is if already postgres://)
    return u.toString();
  } catch {
    return trimmed;
  }
}

export function normalizeMysqlUrl(url: string): string {
  let trimmed = url.trim();
  // Some dashboards export mysql2:// — mysql2 driver accepts mysql://
  if (/^mysql2:\/\//i.test(trimmed)) {
    trimmed = 'mysql://' + trimmed.slice('mysql2://'.length);
  }
  return trimmed;
}

/** Extract DB name from mongodb://…/dbname or mongodb+srv://…/dbname */
export function mongoDbFromUri(url: string): string | undefined {
  try {
    const u = new URL(url.trim());
    const name = u.pathname.replace(/^\//, '').split('?')[0];
    return name || undefined;
  } catch {
    return undefined;
  }
}

export function friendlyConnectionError(kind: string, err: unknown): Error {
  const msg = err instanceof Error ? err.message : String(err);
  const tips: string[] = [];
  if (/ENOTFOUND|getaddrinfo/i.test(msg)) {
    tips.push('Check host spelling (Neon/Supabase/Atlas hostname).');
  }
  if (/password|SASL|authentication|28P01|access denied/i.test(msg)) {
    tips.push('Check user/password; URL-encode special characters in the password.');
  }
  if (/SSL|certificate|self signed|CERT/i.test(msg)) {
    tips.push('Hosted DBs usually need ?sslmode=require (Postgres) or SSL enabled (MySQL).');
  }
  if (/ECONNREFUSED|timeout|ETIMEDOUT/i.test(msg)) {
    tips.push('Is the database reachable from this machine? Check IP allowlists / pooler URL.');
  }
  if (/no default database|database name/i.test(msg)) {
    tips.push('Include the database name in the URL path (…/dbname).');
  }
  const suffix = tips.length ? ` — ${tips.join(' ')}` : '';
  return new Error(`${kind} connection failed: ${msg}${suffix}`);
}
