import { getSessionAuth, logAudit, requireAuth } from '../../_lib/auth';
import { isModeratorRole } from '../../_lib/community';
import { errorResponse, json, requireDb } from '../../_lib/http';
import { DEFAULT_MONTHLY_BANDWIDTH_BYTES } from '../../_lib/media';
import { resolveMediaStorage } from '../../_lib/mediaStorage';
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

async function authorizeMediaRead(
  env: Env,
  request: Request,
  id: string,
): Promise<{ row: MediaRow } | Response> {
  const db = requireDb(env);
  if (db instanceof Response) return db;

  if (!id) return errorResponse(400, 'INVALID_ID', 'Thiếu mã tệp media.');

  const row = await db
    .prepare(
      'SELECT id, owner_id, r2_key, mime_type, media_kind, size_bytes, moderation_status FROM media_objects WHERE id = ? LIMIT 1',
    )
    .bind(id)
    .first<MediaRow>();

  if (!row) {
    return errorResponse(404, 'MEDIA_NOT_FOUND', 'Không tìm thấy tệp media.');
  }

  if (row.moderation_status !== 'approved') {
    const auth = await getSessionAuth(db, request);
    const allowed = auth && (auth.user.id === row.owner_id || isModeratorRole(auth.user.role));
    if (!allowed) {
      return errorResponse(404, 'MEDIA_NOT_FOUND', 'Tệp media không tồn tại hoặc chưa được công bố.');
    }
  }

  return { row };
}

export const onRequestHead: PagesFunction<Env> = async context => {
  const id = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  const authorized = await authorizeMediaRead(context.env, context.request, id);
  if (authorized instanceof Response) return authorized;
  const { row } = authorized;

  const storage = resolveMediaStorage(context.env, row.r2_key);
  if (!storage.isConfigured()) {
    return errorResponse(503, 'MEDIA_NOT_CONFIGURED', 'Kho lưu trữ media chưa được cấu hình.');
  }

  const headers = new Headers();
  headers.set('Content-Type', row.mime_type);
  headers.set('Content-Length', String(row.size_bytes));
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', row.moderation_status === 'approved' ? 'public, max-age=3600' : 'private, no-store');
  return new Response(null, { status: 200, headers });
};

export const onRequestGet: PagesFunction<Env> = async context => {
  if (context.env.MEDIA_DELIVERY_PAUSED === 'true') {
    return errorResponse(
      503,
      'MEDIA_DELIVERY_PAUSED',
      'Hệ thống đang tạm ngưng phân phối tệp đa phương tiện để bảo vệ hạn mức miễn phí.',
    );
  }

  const id = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  const authorized = await authorizeMediaRead(context.env, context.request, id);
  if (authorized instanceof Response) return authorized;
  const { row } = authorized;

  const storage = resolveMediaStorage(context.env, row.r2_key);
  if (!storage.isConfigured()) {
    return errorResponse(503, 'MEDIA_NOT_CONFIGURED', 'Kho lưu trữ media chưa được cấu hình.');
  }

  // Enforce hard monthly bandwidth cap on GET delivery so bandwidth cannot drain after uploads pause
  if (context.env.DB) {
    const monthlyBwLimit =
      Number(context.env.MEDIA_MONTHLY_BANDWIDTH_BYTES ?? DEFAULT_MONTHLY_BANDWIDTH_BYTES) ||
      DEFAULT_MONTHLY_BANDWIDTH_BYTES;
    const monthKey = `media:bw:${new Date().toISOString().slice(0, 7)}`;
    const bwRow = await context.env.DB.prepare('SELECT used FROM usage_quotas WHERE key = ?')
      .bind(monthKey)
      .first<{ used: number }>()
      .catch(() => null);
    if (Number(bwRow?.used ?? 0) >= monthlyBwLimit) {
      return errorResponse(
        503,
        'MEDIA_BANDWIDTH_LIMIT_REACHED',
        'Băng thông đa phương tiện trong tháng đã đạt ngưỡng miễn phí. Hệ thống tạm ngưng phân phối media cộng đồng.',
      );
    }
  }

  const fetched = await storage.get(row.r2_key, {
    mimeType: row.mime_type,
    mediaKind: row.media_kind === 'video' ? 'video' : 'image',
    rangeHeader: context.request.headers.get('Range'),
  });
  if (!fetched) {
    return errorResponse(404, 'MEDIA_OBJECT_MISSING', 'Không tìm thấy dữ liệu tệp trên kho lưu trữ.');
  }

  // Track approximate monthly served bandwidth in D1 usage_quotas (best-effort, non-blocking)
  if (context.env.DB && row.size_bytes > 0) {
    const monthKey = `media:bw:${new Date().toISOString().slice(0, 7)}`;
    const nowIso = new Date().toISOString();
    context.waitUntil(
      context.env.DB.prepare(
        `INSERT INTO usage_quotas (key, used, updated_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(key) DO UPDATE SET used = used + ?2, updated_at = ?3`,
      )
        .bind(monthKey, row.size_bytes, nowIso)
        .run()
        .catch(() => {}),
    );
  }

  const headers = new Headers();
  headers.set('Content-Type', fetched.contentType || row.mime_type);
  headers.set('Content-Disposition', 'inline');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', row.moderation_status === 'approved' ? 'public, max-age=3600' : 'private, no-store');
  if (fetched.contentRange) headers.set('Content-Range', fetched.contentRange);
  if (fetched.acceptRanges) headers.set('Accept-Ranges', fetched.acceptRanges);

  return new Response(fetched.body, { status: fetched.status, headers });
};

export const onRequestDelete: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const id = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!id) return errorResponse(400, 'INVALID_ID', 'Thiếu mã tệp media.');

  const row = await db
    .prepare('SELECT id, owner_id, r2_key, media_kind FROM media_objects WHERE id = ? LIMIT 1')
    .bind(id)
    .first<{ id: string; owner_id: string; r2_key: string; media_kind: string }>();

  if (!row) return errorResponse(404, 'MEDIA_NOT_FOUND', 'Không tìm thấy tệp media.');

  if (row.owner_id !== auth.user.id && !isModeratorRole(auth.user.role)) {
    return errorResponse(403, 'FORBIDDEN', 'Bạn không có quyền xóa tệp media này.');
  }

  // Delete D1 metadata first so the media URL immediately stops resolving, then delete from storage provider
  await db.prepare('DELETE FROM media_objects WHERE id = ?').bind(id).run();
  const storage = resolveMediaStorage(context.env, row.r2_key);
  if (storage.isConfigured()) {
    await storage.delete(row.r2_key, row.media_kind === 'video' ? 'video' : 'image').catch(() => {});
  }
  await logAudit(db, auth.user.id, 'media.delete', 'media', id);

  return json({ ok: true });
};
