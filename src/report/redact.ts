/** Strip credentials from connection strings for UI / logs / exports. */
export function redactSecret(value: string): string {
  if (!value) return value;
  // user:pass@ → user:***@
  let out = value.replace(
    /((?:mysql2?|postgres(?:ql)?|mongodb(?:\+srv)?):\/\/[^:/?#\s]+):([^@/?#\s]*)@/gi,
    '$1:***@',
  );
  // query params that look like secrets
  out = out.replace(
    /([?&](?:password|pass|pwd|token|secret|api[_-]?key)=)[^&]*/gi,
    '$1***',
  );
  return out;
}

export function redactDeep<T>(value: T): T {
  if (typeof value === 'string') return redactSecret(value) as T;
  if (Array.isArray(value)) return value.map((v) => redactDeep(v)) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (/password|secret|token|credential/i.test(k) && typeof v === 'string') {
        out[k] = '***';
      } else {
        out[k] = redactDeep(v);
      }
    }
    return out as T;
  }
  return value;
}
