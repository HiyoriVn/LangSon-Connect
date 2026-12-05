import { logAudit, requireAuth } from '../../_lib/auth';
import { errorResponse, json, parseJsonBody, requireDb } from '../../_lib/http';
import { makePairKey } from '../../_lib/social';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<{ userId?: unknown }>(context.request, 4 * 1024);
  if (parsed.error) return parsed.error;

  const targetId = typeof parsed.data?.userId === 'string' ? parsed.data.userId.trim() : '';
  if (!targetId) return errorResponse(400, 'INVALID_USER_ID', 'Thiếu mã người dùng cần chặn.');
  if (targetId === auth.user.id) {
    return errorResponse(400, 'SELF_BLOCK', 'Bạn không thể tự chặn chính mình.');
  }

  const nowIso = new Date().toISOString();
  await db
    .prepare('INSERT OR IGNORE INTO user_blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)')
    .bind(auth.user.id, targetId, nowIso)
    .run();

  // Remove any existing friendship or pending request between them
  const pairKey = makePairKey(auth.user.id, targetId);
  await db.prepare('DELETE FROM friendships WHERE pair_key = ?').bind(pairKey).run();

  await logAudit(db, auth.user.id, 'friends.block', 'user', targetId);
  return json({ ok: true });
};

export const onRequestDelete: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const targetId = (new URL(context.request.url).searchParams.get('userId') ?? '').trim();
  if (!targetId) return errorResponse(400, 'INVALID_USER_ID', 'Thiếu mã người dùng cần bỏ chặn.');

  await db
    .prepare('DELETE FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?')
    .bind(auth.user.id, targetId)
    .run();

  await logAudit(db, auth.user.id, 'friends.unblock', 'user', targetId);
  return json({ ok: true });
};
