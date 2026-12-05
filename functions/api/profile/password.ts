import { logAudit, requireAuth } from '../../_lib/auth';
import { hashPassword, verifyPassword } from '../../_lib/crypto';
import { errorResponse, json, parseJsonBody, requireDb } from '../../_lib/http';
import { consumeRateLimit } from '../../_lib/rateLimit';
import type { Env } from '../../_lib/types';
import { validatePassword } from '../../_lib/validation';

interface ChangePasswordPayload {
  currentPassword?: unknown;
  newPassword?: unknown;
}

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const rate = await consumeRateLimit(db, `profile:password:${auth.user.id}`, 8, 15 * 60, 15 * 60);
  if (!rate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Bạn đã thử đổi mật khẩu quá nhiều lần. Vui lòng thử lại sau.',
      { retryAfter: rate.retryAfter },
      { 'Retry-After': String(rate.retryAfter) },
    );
  }

  const parsed = await parseJsonBody<ChangePasswordPayload>(context.request, 8 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  if (typeof body.currentPassword !== 'string' || !body.currentPassword) {
    return errorResponse(400, 'CURRENT_PASSWORD_REQUIRED', 'Vui lòng nhập mật khẩu hiện tại.');
  }

  const newPasswordError = validatePassword(body.newPassword);
  if (newPasswordError) {
    return errorResponse(400, 'INVALID_NEW_PASSWORD', newPasswordError);
  }

  if (body.currentPassword === body.newPassword) {
    return errorResponse(400, 'SAME_PASSWORD', 'Mật khẩu mới cần khác mật khẩu hiện tại.');
  }

  const matchesCurrent = await verifyPassword(body.currentPassword, auth.dbUser.password_hash);
  if (!matchesCurrent) {
    return errorResponse(401, 'INVALID_CURRENT_PASSWORD', 'Mật khẩu hiện tại không đúng.');
  }

  const nextHash = await hashPassword(body.newPassword as string);
  const nowIso = new Date().toISOString();

  await db
    .prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
    .bind(nextHash, nowIso, auth.user.id)
    .run();

  // Revoke other active sessions while keeping the current session signed in
  await db
    .prepare('DELETE FROM sessions WHERE user_id = ? AND id != ?')
    .bind(auth.user.id, auth.sessionId)
    .run();

  await logAudit(db, auth.user.id, 'profile.password_change', 'user', auth.user.id);
  return json({ ok: true, message: 'Đã cập nhật mật khẩu và đăng xuất các thiết bị khác.' });
};
