interface RateLimitRow {
  count: number;
  window_start: number;
  blocked_until: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfter: number;
  remaining: number;
}

/**
 * Atomic D1-backed rate limiter safe under concurrent Worker requests.
 */
export async function consumeRateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSeconds: number,
  blockSeconds = windowSeconds,
): Promise<RateLimitResult> {
  const now = Math.floor(Date.now() / 1000);

  const row = await db
    .prepare(
      `INSERT INTO auth_rate_limits (key, count, window_start, blocked_until)
       VALUES (?1, 1, ?2, 0)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE
           WHEN auth_rate_limits.blocked_until > ?2 THEN auth_rate_limits.count
           WHEN (?2 - auth_rate_limits.window_start) >= ?3 THEN 1
           ELSE auth_rate_limits.count + 1
         END,
         window_start = CASE
           WHEN auth_rate_limits.blocked_until > ?2 THEN auth_rate_limits.window_start
           WHEN (?2 - auth_rate_limits.window_start) >= ?3 THEN ?2
           ELSE auth_rate_limits.window_start
         END,
         blocked_until = CASE
           WHEN auth_rate_limits.blocked_until > ?2 THEN auth_rate_limits.blocked_until
           WHEN (?2 - auth_rate_limits.window_start) >= ?3 THEN 0
           WHEN (auth_rate_limits.count + 1) > ?4 THEN (?2 + ?5)
           ELSE 0
         END
       RETURNING count, window_start, blocked_until`,
    )
    .bind(key, now, windowSeconds, limit, blockSeconds)
    .first<RateLimitRow>();

  if (!row) {
    return { allowed: true, retryAfter: 0, remaining: Math.max(0, limit - 1) };
  }

  if (row.blocked_until > now || row.count > limit) {
    return {
      allowed: false,
      retryAfter: Math.max(1, row.blocked_until - now),
      remaining: 0,
    };
  }

  return {
    allowed: true,
    retryAfter: 0,
    remaining: Math.max(0, limit - row.count),
  };
}

export async function resetRateLimit(db: D1Database, key: string): Promise<void> {
  await db.prepare('DELETE FROM auth_rate_limits WHERE key = ?').bind(key).run();
}
