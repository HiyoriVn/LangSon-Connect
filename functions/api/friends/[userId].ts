import { logAudit, requireAuth } from '../../_lib/auth';
import { errorResponse, json, requireDb } from '../../_lib/http';
import { makePairKey } from '../../_lib/social';
import type { Env } from '../../_lib/types';

export const onRequestDelete: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const targetId = typeof context.params.userId === 'string' ? context.params.userId.trim() : '';
  if (!targetId) return errorResponse(400, 'INVALID_USER_ID', 'Thiếu mã người dùng.');

  const pairKey = makePairKey(auth.user.id, targetId);
  await db.prepare('DELETE FROM friendships WHERE pair_key = ?').bind(pairKey).run();
  await logAudit(db, auth.user.id, 'friends.unfriend', 'user', targetId);

  return json({ ok: true });
};
