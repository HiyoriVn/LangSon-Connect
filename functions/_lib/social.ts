import type { Env } from './types';

export function makePairKey(userA: string, userB: string): string {
  return userA < userB ? `${userA}:${userB}` : `${userB}:${userA}`;
}

export function isMessagingEnabled(env: Env): boolean {
  return env.MESSAGING_ENABLED === 'true';
}

export async function canUseMessaging(db: D1Database, userId: string): Promise<boolean> {
  const row = await db
    .prepare("SELECT 1 FROM users WHERE id = ? AND status = 'active' LIMIT 1")
    .bind(userId)
    .first();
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
