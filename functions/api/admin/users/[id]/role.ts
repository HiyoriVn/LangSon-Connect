import { logAudit, requireRole, toPublicUser } from '../../../../_lib/auth';
import { errorResponse, json, parseJsonBody, requireDb } from '../../../../_lib/http';
import { USER_ROLES } from '../../../../_lib/types';
import type { DbUser, Env, UserRole } from '../../../../_lib/types';

interface UpdateRolePayload {
  role?: unknown;
}

export const onRequestPatch: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin']);
  if (auth instanceof Response) return auth;

  const targetId = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!targetId) {
    return errorResponse(400, 'INVALID_USER_ID', 'Thiếu mã tài khoản cần cập nhật.');
  }

  const parsed = await parseJsonBody<UpdateRolePayload>(context.request, 4 * 1024);
  if (parsed.error) return parsed.error;

  const nextRole = parsed.data?.role;
  if (typeof nextRole !== 'string' || !USER_ROLES.includes(nextRole as UserRole)) {
    return errorResponse(400, 'INVALID_ROLE', 'Vai trò không hợp lệ. Chỉ chấp nhận: user, editor, moderator, admin.');
  }

  const target = await db
    .prepare('SELECT * FROM users WHERE id = ? LIMIT 1')
    .bind(targetId)
    .first<DbUser>();

  if (!target) {
    return errorResponse(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.');
  }

  if (target.role === 'admin' && nextRole !== 'admin') {
    const adminCount = await db
      .prepare("SELECT COUNT(*) AS count FROM users WHERE role = 'admin' AND status = 'active'")
      .first<{ count: number }>();
    if ((adminCount?.count ?? 0) <= 1) {
      return errorResponse(400, 'LAST_ADMIN_PROTECTED', 'Không thể hạ quyền quản trị viên cuối cùng.');
    }
  }

  const nowIso = new Date().toISOString();
  await db
    .prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?')
    .bind(nextRole, nowIso, targetId)
    .run();

  const updated = await db
    .prepare('SELECT * FROM users WHERE id = ?')
    .bind(targetId)
    .first<DbUser>();

  await logAudit(db, auth.user.id, 'admin.user_role_update', 'user', targetId, {
    from: target.role,
    to: nextRole,
  });

  return json({ ok: true, user: updated ? toPublicUser(updated) : null });
};
