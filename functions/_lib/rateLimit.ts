interface RateLimitRow {
  key: string;
  count: number;
  window_start: number;
  blocked_until: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfter: number;
  remaining: number;
}

export async function consumeRateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSeconds: number,
  blockSeconds = windowSeconds,
): Promise<RateLimitResult> {
  const now = Math.floor(Date.now() / 1000);
  const existing = await db
    .prepare('SELECT key, count, window_start, blocked_until FROM auth_rate_limits WHERE key = ?')
    .bind(key)
    .first<RateLimitRow>();

  if (existing && existing.blocked_until > now) {
    return {
      allowed: false,
      retryAfter: existing.blocked_until - now,
      remaining: 0,
    };
  }

  if (!existing || now - existing.window_start >= windowSeconds) {
    await db
      .prepare(
        `INSERT INTO auth_rate_limits (key, count, window_start, blocked_until)
         VALUES (?, 1, ?, 0)
         ON CONFLICT(key) DO UPDATE SET count = 1, window_start = excluded.window_start, blocked_until = 0`,
      )
      .bind(key, now)
      .run();
    return { allowed: true, retryAfter: 0, remaining: Math.max(0, limit - 1) };
  }

  const nextCount = existing.count + 1;
  if (nextCount > limit) {
    const blockedUntil = now + blockSeconds;
    await db
      .prepare('UPDATE auth_rate_limits SET count = ?, blocked_until = ? WHERE key = ?')
      .bind(nextCount, blockedUntil, key)
      .run();
    return { allowed: false, retryAfter: blockSeconds, remaining: 0 };
  }

  await db
    .prepare('UPDATE auth_rate_limits SET count = ? WHERE key = ?')
    .bind(nextCount, key)
    .run();

  return { allowed: true, retryAfter: 0, remaining: Math.max(0, limit - nextCount) };
}

export async function resetRateLimit(db: D1Database, key: string): Promise<void> {
  await db.prepare('DELETE FROM auth_rate_limits WHERE key = ?').bind(key).run();
}
