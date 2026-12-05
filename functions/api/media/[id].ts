import { getSessionAuth, logAudit, requireAuth } from '../../_lib/auth';
import { isModeratorRole } from '../../_lib/community';
import { errorResponse, json, requireDb } from '../../_lib/http';
import type { Env } from '../../_lib/types';

interface MediaRow {
  id: string;
  owner_id: string;
  r2_key: string;
  mime_type: string;
  media_kind: string;
  size_bytes: number;
  moderation_status: string;
}

export const onRequestGet: PagesFunction<Env> = async context => {
  if (!context.env.MEDIA) {
    return errorResponse(503, 'MEDIA_NOT_CONFIGURED', 'Lưu trữ R2 chưa được cấu hình.');
  }

  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const id = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!id) return errorResponse(400, 'INVALID_ID', 'Thiếu mã tệp media.');

  const row = await db
    .prepare('SELECT id, owner_id, r2_key, mime_type, media_kind, size_bytes, moderation_status FROM media_objects WHERE id = ? LIMIT 1')
    .bind(id)
    .first<MediaRow>();

  if (!row) {
    return errorResponse(404, 'MEDIA_NOT_FOUND', 'Không tìm thấy tệp media.');
  }

  if (row.moderation_status !== 'approved') {
    const auth = await getSessionAuth(db, context.request);
    const allowed = auth && (auth.user.id === row.owner_id || isModeratorRole(auth.user.role));
    if (!allowed) {
      return errorResponse(404, 'MEDIA_NOT_FOUND', 'Tệp media không tồn tại hoặc chưa được công bố.');
    }
  }

  const obj = await context.env.MEDIA.get(row.r2_key);
  if (!obj) {
    return errorResponse(404, 'MEDIA_OBJECT_MISSING', 'Không tìm thấy dữ liệu tệp trên kho lưu trữ.');
  }

  const headers = new Headers();
  headers.set('Content-Type', row.mime_type);
  headers.set('Content-Disposition', 'inline');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', row.moderation_status === 'approved' ? 'public, max-age=3600' : 'no-store');

  return new Response(obj.body, { status: 200, headers });
};

export const onRequestDelete: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const id = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!id) return errorResponse(400, 'INVALID_ID', 'Thiếu mã tệp media.');

  const row = await db
    .prepare('SELECT id, owner_id, r2_key FROM media_objects WHERE id = ? LIMIT 1')
    .bind(id)
    .first<{ id: string; owner_id: string; r2_key: string }>();

  if (!row) return errorResponse(404, 'MEDIA_NOT_FOUND', 'Không tìm thấy tệp media.');

  if (row.owner_id !== auth.user.id && !isModeratorRole(auth.user.role)) {
    return errorResponse(403, 'FORBIDDEN', 'Bạn không có quyền xóa tệp media này.');
  }

  // Delete D1 metadata first so the media URL immediately stops resolving, then delete from R2
  await db.prepare('DELETE FROM media_objects WHERE id = ?').bind(id).run();
  if (context.env.MEDIA) {
    await context.env.MEDIA.delete(row.r2_key).catch(() => {});
  }
  await logAudit(db, auth.user.id, 'media.delete', 'media', id);

  return json({ ok: true });
};
