import type { Env } from './types';

export function makePairKey(userA: string, userB: string): string {
  return userA < userB ? `${userA}:${userB}` : `${userB}:${userA}`;
}

export function isMessagingEnabled(env: Env): boolean {
  return env.APP_ENV === 'preview' && env.MESSAGING_ENABLED === 'true';
}

export async function canUseMessaging(db: D1Database, userId: string): Promise<boolean> {
  const row = await db.prepare(
    `SELECT 1 FROM preview_messaging_access a JOIN users u ON u.id = a.user_id
     WHERE a.user_id = ? AND u.status = 'active'`,
  ).bind(userId).first();
  return Boolean(row);
}

export async function isBlockedEitherWay(
  db: D1Database,
  userA: string,
  userB: string,
): Promise<boolean> {
  const row = await db
    .prepare(
      `SELECT 1 AS blocked FROM user_blocks
       WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)
       LIMIT 1`,
    )
    .bind(userA, userB, userB, userA)
    .first();
  return Boolean(row);
}

export async function areFriends(
  db: D1Database,
  userA: string,
  userB: string,
): Promise<boolean> {
  const pairKey = makePairKey(userA, userB);
  const row = await db
    .prepare("SELECT 1 AS ok FROM friendships WHERE pair_key = ? AND status = 'accepted' LIMIT 1")
    .bind(pairKey)
    .first();
  return Boolean(row);
}
