import { logAudit, requireAuth, toPublicUser } from '../_lib/auth';
import { errorResponse, json, parseJsonBody, requireDb } from '../_lib/http';
import { consumeRateLimit } from '../_lib/rateLimit';
import type { DbUser, Env } from '../_lib/types';
import { validateAvatarUrl, validateBio, validateDisplayName } from '../_lib/validation';

interface UpdateProfilePayload {
  displayName?: unknown;
  bio?: unknown;
  avatarUrl?: unknown;
}

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  return json({ ok: true, user: auth.user });
};

export const onRequestPatch: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const rate = await consumeRateLimit(db, `profile:update:${auth.user.id}`, 20, 15 * 60, 5 * 60);
  if (!rate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Bạn cập nhật hồ sơ quá nhanh. Vui lòng thử lại sau vài phút.',
      { retryAfter: rate.retryAfter },
      { 'Retry-After': String(rate.retryAfter) },
    );
  }

  const parsed = await parseJsonBody<UpdateProfilePayload>(context.request, 240 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  let nextDisplayName = auth.dbUser.display_name;
  let nextBio = auth.dbUser.bio;
  let nextAvatarUrl = auth.dbUser.avatar_url;

  if (body.displayName !== undefined) {
    const check = validateDisplayName(body.displayName);
    if (check.error || !check.value) {
      return errorResponse(400, 'INVALID_DISPLAY_NAME', check.error ?? 'Tên hiển thị không hợp lệ.');
    }
    nextDisplayName = check.value;
  }

  if (body.bio !== undefined) {
    const check = validateBio(body.bio);
    if (check.error || check.value === undefined) {
      return errorResponse(400, 'INVALID_BIO', check.error ?? 'Giới thiệu bản thân không hợp lệ.');
    }
    nextBio = check.value;
  }

  if (body.avatarUrl !== undefined) {
    const check = validateAvatarUrl(body.avatarUrl);
    if (check.error) {
      return errorResponse(400, 'INVALID_AVATAR', check.error);
    }
    nextAvatarUrl = check.value ?? null;
  }

  const avatarMediaId = nextAvatarUrl !== auth.dbUser.avatar_url && nextAvatarUrl?.startsWith('/api/media/')
    ? nextAvatarUrl.slice('/api/media/'.length)
    : null;
  const nowIso = new Date().toISOString();
  const saved = await db
    .prepare(
      `UPDATE users
       SET display_name = ?, bio = ?, avatar_url = ?, updated_at = ?
       WHERE id = ?5 AND (?6 IS NULL OR EXISTS (
         SELECT 1 FROM media_objects
         WHERE id = ?6 AND owner_id = ?5 AND target_type = 'unattached' AND target_id = ?5
           AND media_kind = 'image' AND moderation_status = 'approved'
       ))`,
    )
    .bind(nextDisplayName, nextBio, nextAvatarUrl, nowIso, auth.user.id, avatarMediaId)
    .run();
  if (avatarMediaId && saved.meta.changes === 0) {
    return errorResponse(400, 'INVALID_AVATAR', 'Ảnh đại diện tải lên không có sẵn cho tài khoản này.');
  }

  const updated = await db
    .prepare('SELECT * FROM users WHERE id = ?')
    .bind(auth.user.id)
    .first<DbUser>();

  if (!updated) {
    return errorResponse(404, 'USER_NOT_FOUND', 'Không tìm thấy tài khoản.');
  }

  await logAudit(db, auth.user.id, 'profile.update', 'user', auth.user.id);
  return json({ ok: true, user: toPublicUser(updated) });
};
