export interface QuotaResult {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
}

/**
 * Atomically checks and reserves `units` against `limit` in D1 `usage_quotas`.
 * Prevents concurrent race conditions from exceeding cost caps.
 */
export async function consumeAtomicQuota(
  db: D1Database,
  key: string,
  units: number,
  limit: number,
): Promise<QuotaResult> {
  if (units <= 0 || units > limit) {
    return { allowed: false, used: 0, limit, remaining: 0 };
  }

  const nowIso = new Date().toISOString();

  // First ensure row exists with 0 if missing, then atomically increment ONLY when used + units <= limit
  await db
    .prepare(
      `INSERT INTO usage_quotas (key, used, updated_at)
       VALUES (?, 0, ?)
       ON CONFLICT(key) DO NOTHING`,
    )
    .bind(key, nowIso)
    .run();

  const updated = await db
    .prepare(
      `UPDATE usage_quotas
       SET used = used + ?1, updated_at = ?2
       WHERE key = ?3 AND (used + ?1) <= ?4
       RETURNING used`,
    )
    .bind(units, nowIso, key, limit)
    .first<{ used: number }>();

  if (!updated) {
    const current = await db
      .prepare('SELECT used FROM usage_quotas WHERE key = ?')
      .bind(key)
      .first<{ used: number }>();
    const used = Number(current?.used ?? limit);
    return {
      allowed: false,
      used,
      limit,
      remaining: Math.max(0, limit - used),
    };
  }

  const used = Number(updated.used);
  return {
    allowed: true,
    used,
    limit,
    remaining: Math.max(0, limit - used),
  };
}
