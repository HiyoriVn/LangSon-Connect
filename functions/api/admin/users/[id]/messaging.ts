import { logAudit, requireRole } from '../../../../_lib/auth';
import { errorResponse, json, parseJsonBody, requireDb } from '../../../../_lib/http';
import type { Env } from '../../../../_lib/types';

export const onRequestPatch: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin']);
  if (auth instanceof Response) return auth;

  const targetId = String(context.params.id ?? '').trim();
  if (!targetId) {
    return errorResponse(400, 'INVALID_USER', 'Thiếu mã tài khoản.');
  }

  const parsed = await parseJsonBody<{ enabled?: unknown }>(context.request, 4 * 1024);
  if (parsed.error) return parsed.error;
  if (typeof parsed.data?.enabled !== 'boolean') {
    return errorResponse(400, 'INVALID_ENABLED', 'Trường enabled phải là kiểu boolean (true/false).');
  }
  const enabled = parsed.data.enabled;

  const target = await db
    .prepare('SELECT id, username, status FROM users WHERE id = ?')
    .bind(targetId)
    .first<{ id: string; username: string; status: string }>();
  if (!target) {
    return errorResponse(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.');
  }

  if (enabled) {
    if (target.status !== 'active') {
      return errorResponse(400, 'USER_INACTIVE', 'Chỉ có thể cấp quyền thử nhắn tin cho tài khoản đang hoạt động.');
    }
    await db
      .prepare('INSERT INTO preview_messaging_access (user_id) VALUES (?) ON CONFLICT(user_id) DO NOTHING')
      .bind(target.id)
      .run();
    await logAudit(db, auth.user.id, 'admin.messaging_access_grant', 'user', target.id, {
      username: target.username,
    });
  } else {
    await db.prepare('DELETE FROM preview_messaging_access WHERE user_id = ?').bind(target.id).run();
    await logAudit(db, auth.user.id, 'admin.messaging_access_revoke', 'user', target.id, {
      username: target.username,
    });
  }

  return json({
    ok: true,
    userId: target.id,
    hasMessagingAccess: enabled,
  });
};
