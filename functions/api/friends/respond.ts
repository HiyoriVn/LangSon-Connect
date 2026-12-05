import { logAudit, requireAuth } from '../../_lib/auth';
import { createNotification } from '../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../_lib/http';
import { isBlockedEitherWay } from '../../_lib/social';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<{ requestId?: unknown; action?: unknown }>(context.request, 4 * 1024);
  if (parsed.error) return parsed.error;

  const requestId = typeof parsed.data?.requestId === 'string' ? parsed.data.requestId.trim() : '';
  const action = parsed.data?.action;
  if (!requestId || (action !== 'accept' && action !== 'reject' && action !== 'cancel')) {
    return errorResponse(400, 'INVALID_INPUT', 'Thiếu mã lời mời hoặc hành động (accept, reject, cancel).');
  }

  const reqRow = await db
    .prepare('SELECT id, requester_id, addressee_id, status FROM friendships WHERE id = ? LIMIT 1')
    .bind(requestId)
    .first<{ id: string; requester_id: string; addressee_id: string; status: string }>();

  if (!reqRow || reqRow.status !== 'pending') {
    return errorResponse(404, 'REQUEST_NOT_FOUND', 'Lời mời kết bạn không tồn tại hoặc đã được xử lý.');
  }

  if (action === 'cancel') {
    if (reqRow.requester_id !== auth.user.id) {
      return errorResponse(403, 'FORBIDDEN', 'Chỉ người gửi mới có thể hủy lời mời này.');
    }
    await db.prepare('DELETE FROM friendships WHERE id = ?').bind(requestId).run();
    await logAudit(db, auth.user.id, 'friends.request_cancel', 'friendship', requestId);
    return json({ ok: true, action: 'cancel' });
  }

  if (reqRow.addressee_id !== auth.user.id) {
    return errorResponse(403, 'FORBIDDEN', 'Chỉ người nhận mới có thể chấp nhận hoặc từ chối lời mời này.');
  }

  if (action === 'reject') {
    await db.prepare('DELETE FROM friendships WHERE id = ?').bind(requestId).run();
    await logAudit(db, auth.user.id, 'friends.request_reject', 'friendship', requestId);
    return json({ ok: true, action: 'reject' });
  }

  if (await isBlockedEitherWay(db, reqRow.requester_id, reqRow.addressee_id)) {
    await db.prepare('DELETE FROM friendships WHERE id = ?').bind(requestId).run();
    return errorResponse(403, 'USER_BLOCKED', 'Không thể kết bạn do có trạng thái chặn.');
  }

  const nowIso = new Date().toISOString();
  await db
    .prepare("UPDATE friendships SET status = 'accepted', updated_at = ? WHERE id = ?")
    .bind(nowIso, requestId)
    .run();

  await createNotification(
    db,
    reqRow.requester_id,
    'friend_accept',
    'Đã chấp nhận kết bạn',
    `${auth.user.displayName} (@${auth.user.username}) đã chấp nhận lời mời kết bạn của bạn.`,
    '#/friends',
  );

  await logAudit(db, auth.user.id, 'friends.request_accept', 'friendship', requestId);
  return json({ ok: true, action: 'accept' });
};
