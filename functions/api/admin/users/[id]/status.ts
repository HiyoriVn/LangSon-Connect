import { logAudit, requireRole, toPublicUser } from '../../../../_lib/auth';
import { errorResponse, json, parseJsonBody, requireDb } from '../../../../_lib/http';
import type { DbUser, Env } from '../../../../_lib/types';

export const onRequestPatch: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin']);
  if (auth instanceof Response) return auth;

  const targetId = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!targetId) return errorResponse(400, 'INVALID_USER_ID', 'Thiếu mã tài khoản.');

  if (targetId === auth.user.id) {
    return errorResponse(400, 'SELF_STATUS_PROTECTED', 'Không thể tự khóa tài khoản đang đăng nhập.');
  }

  const parsed = await parseJsonBody<{ status?: unknown }>(context.request, 4 * 1024);
  if (parsed.error) return parsed.error;

  const nextStatus = parsed.data?.status;
  if (nextStatus !== 'active' && nextStatus !== 'suspended') {
    return errorResponse(400, 'INVALID_STATUS', 'Trạng thái chỉ nhận active hoặc suspended.');
  }

  const target = await db.prepare('SELECT * FROM users WHERE id = ? LIMIT 1').bind(targetId).first<DbUser>();
  if (!target) return errorResponse(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.');

  if (target.role === 'admin' && nextStatus === 'suspended') {
    const adminCount = await db
      .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND status = 'active'")
      .first<{ count: number }>();
    if ((adminCount?.count ?? 0) <= 1) {
      return errorResponse(400, 'LAST_ADMIN_PROTECTED', 'Không thể khóa quản trị viên hoạt động cuối cùng.');
    }
  }

  const nowIso = new Date().toISOString();
  await db
    .prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?')
    .bind(nextStatus, nowIso, targetId)
    .run();

  if (nextStatus === 'suspended') {
    await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(targetId).run();
  }

  const updated = await db.prepare('SELECT * FROM users WHERE id = ? LIMIT 1').bind(targetId).first<DbUser>();
  await logAudit(db, auth.user.id, 'admin.user_status_update', 'user', targetId, {
    from: target.status,
    to: nextStatus,
  });

  return json({ ok: true, user: updated ? toPublicUser(updated) : null });
};
