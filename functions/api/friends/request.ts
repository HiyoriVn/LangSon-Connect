import { logAudit, requireAuth } from '../../_lib/auth';
import { createNotification } from '../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../_lib/http';
import { consumeRateLimit } from '../../_lib/rateLimit';
import { isBlockedEitherWay, makePairKey } from '../../_lib/social';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const rate = await consumeRateLimit(db, `friends:req:${auth.user.id}`, 15, 15 * 60, 15 * 60);
  if (!rate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Bạn gửi lời mời kết bạn quá nhanh. Vui lòng thử lại sau.',
      { retryAfter: rate.retryAfter },
      { 'Retry-After': String(rate.retryAfter) },
    );
  }

  const parsed = await parseJsonBody<{ userId?: unknown }>(context.request, 4 * 1024);
  if (parsed.error) return parsed.error;

  const targetId = typeof parsed.data?.userId === 'string' ? parsed.data.userId.trim() : '';
  if (!targetId) return errorResponse(400, 'INVALID_USER_ID', 'Thiếu mã người dùng.');

  if (targetId === auth.user.id) {
    return errorResponse(400, 'SELF_FRIEND_REQUEST', 'Bạn không thể gửi lời mời kết bạn cho chính mình.');
  }

  const target = await db
    .prepare("SELECT id, username, display_name FROM users WHERE id = ? AND status = 'active' LIMIT 1")
    .bind(targetId)
    .first<{ id: string; username: string; display_name: string }>();

  if (!target) return errorResponse(404, 'USER_NOT_FOUND', 'Không tìm thấy người dùng.');

  if (await isBlockedEitherWay(db, auth.user.id, targetId)) {
    return errorResponse(403, 'USER_BLOCKED', 'Không thể gửi lời mời kết bạn tới tài khoản này.');
  }

  const pairKey = makePairKey(auth.user.id, targetId);
  const existing = await db
    .prepare('SELECT id, status, requester_id FROM friendships WHERE pair_key = ? LIMIT 1')
    .bind(pairKey)
    .first<{ id: string; status: string; requester_id: string }>();

  if (existing) {
    if (existing.status === 'accepted') {
      return errorResponse(409, 'ALREADY_FRIENDS', 'Hai bạn đã là bạn bè.');
    }
    if (existing.requester_id === auth.user.id) {
      return errorResponse(409, 'REQUEST_ALREADY_SENT', 'Bạn đã gửi lời mời kết bạn tới người này rồi.');
    }
    return errorResponse(
      409,
      'INCOMING_REQUEST_EXISTS',
      'Người này đã gửi lời mời kết bạn cho bạn. Hãy kiểm tra mục Lời mời đến để chấp nhận.',
    );
  }

  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO friendships (id, requester_id, addressee_id, pair_key, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'pending', ?, ?)`,
    )
    .bind(id, auth.user.id, targetId, pairKey, nowIso, nowIso)
    .run();

  await createNotification(
    db,
    targetId,
    'friend_request',
    'Lời mời kết bạn mới',
    `${auth.user.displayName} (@${auth.user.username}) đã gửi cho bạn lời mời kết bạn.`,
    '#/friends',
  );

  await logAudit(db, auth.user.id, 'friends.request_send', 'user', targetId, { requestId: id });
  return json({ ok: true, requestId: id, status: 'pending' }, { status: 201 });
};
