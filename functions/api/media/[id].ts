import { getSessionAuth, logAudit, requireAuth } from '../../_lib/auth';
import { isModeratorRole } from '../../_lib/community';
import { errorResponse, json, requireDb } from '../../_lib/http';
import { DEFAULT_MONTHLY_BANDWIDTH_BYTES } from '../../_lib/media';
import { consumeAtomicQuota } from '../../_lib/quota';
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
  created_at: string;
  unpublished_avatar: number;
}

const KV_EVENTUAL_CONSISTENCY_WINDOW_MS = 60_000;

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
      `SELECT id, owner_id, r2_key, mime_type, media_kind, size_bytes, moderation_status, created_at,
        (target_type = 'unattached' AND target_id IS owner_id AND NOT EXISTS (
          SELECT 1 FROM users WHERE id = owner_id AND avatar_url = '/api/media/' || media_objects.id
        )) AS unpublished_avatar
       FROM media_objects WHERE id = ?
       AND (target_type <> 'post' OR EXISTS (SELECT 1 FROM community_posts WHERE id = media_objects.target_id))
       AND (target_type <> 'review' OR EXISTS (SELECT 1 FROM item_reviews WHERE id = media_objects.target_id))
       LIMIT 1`,
    )
    .bind(id)
    .first<MediaRow>();

  if (!row) {
    return errorResponse(404, 'MEDIA_NOT_FOUND', 'Không tìm thấy tệp media.');
  }

  if (row.moderation_status !== 'approved' || row.unpublished_avatar) {
    const auth = await getSessionAuth(db, request);
    const allowed = auth && (auth.user.id === row.owner_id || isModeratorRole(auth.user.role));
    if (!allowed) {
      return errorResponse(404, 'MEDIA_NOT_FOUND', 'Tệp media không tồn tại hoặc chưa được công bố.');
    }
  }

  return { row };
}

function deliveryPaused(): Response {
  return errorResponse(503, 'MEDIA_DELIVERY_PAUSED', 'Hệ thống đang tạm ngưng phân phối tệp đa phương tiện.');
}

async function refundBandwidth(db: D1Database, monthKey: string, bytes: number): Promise<void> {
  if (bytes <= 0) return;
  await db
    .prepare('UPDATE usage_quotas SET used = MAX(0, used - ?) WHERE key = ?')
    .bind(bytes, monthKey)
    .run()
    .catch(() => {});
}

export const onRequestHead: PagesFunction<Env> = async context => {
  if (context.env.MEDIA_DELIVERY_PAUSED === 'true') return deliveryPaused();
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
  headers.set('Accept-Ranges', 'bytes');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'private, no-store');
  return new Response(null, { status: 200, headers });
};

export const onRequestGet: PagesFunction<Env> = async context => {
  if (context.env.MEDIA_DELIVERY_PAUSED === 'true') return deliveryPaused();

  const id = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  const authorized = await authorizeMediaRead(context.env, context.request, id);
  if (authorized instanceof Response) return authorized;
  const { row } = authorized;

  const storage = resolveMediaStorage(context.env, row.r2_key);
  if (!storage.isConfigured()) {
    return errorResponse(503, 'MEDIA_NOT_CONFIGURED', 'Kho lưu trữ media chưa được cấu hình.');
  }

  const db = requireDb(context.env);
  if (db instanceof Response) return db;
  const monthlyLimit = Number(context.env.MEDIA_MONTHLY_BANDWIDTH_BYTES ?? DEFAULT_MONTHLY_BANDWIDTH_BYTES)
    || DEFAULT_MONTHLY_BANDWIDTH_BYTES;
  const monthKey = `media:bw:${new Date().toISOString().slice(0, 7)}`;
  // Reserve the whole object because upstream can ignore Range and return 200.
  const quota = await consumeAtomicQuota(db, monthKey, row.size_bytes, monthlyLimit);
  if (!quota.allowed) {
    return errorResponse(503, 'MEDIA_BANDWIDTH_LIMIT_REACHED', 'Băng thông đa phương tiện đã đạt ngưỡng.');
  }

  const rangeHeader = context.request.headers.has('If-Range') ? null : context.request.headers.get('Range');
  const fetched = await storage.get(row.r2_key, {
    mimeType: row.mime_type,
    mediaKind: row.media_kind === 'video' ? 'video' : 'image',
    rangeHeader,
  });
  if (!fetched) {
    await refundBandwidth(db, monthKey, row.size_bytes);
    const createdMs = Date.parse(row.created_at);
    if (
      row.r2_key.startsWith('kv:') &&
      Number.isFinite(createdMs) &&
      Date.now() - createdMs < KV_EVENTUAL_CONSISTENCY_WINDOW_MS
    ) {
      return errorResponse(
        503,
        'MEDIA_SYNCING',
        'Tệp media đang được đồng bộ trên mạng lưới, vui lòng thử lại sau vài giây.',
        { retryAfter: 2 },
        { 'Retry-After': '2', 'Cache-Control': 'no-store' },
      );
    }
    return errorResponse(404, 'MEDIA_OBJECT_MISSING', 'Không tìm thấy dữ liệu tệp trên kho lưu trữ.');
  }

  if (fetched.status === 416) {
    await refundBandwidth(db, monthKey, row.size_bytes);
    const headers = new Headers();
    headers.set('Content-Range', fetched.contentRange ?? `bytes */${row.size_bytes}`);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Content-Length', '0');
    headers.set('Cache-Control', 'private, no-store');
    return new Response(null, { status: 416, headers });
  }

  const range = fetched.status === 206 && /^bytes (\d+)-(\d+)\/(\d+)$/.exec(fetched.contentRange ?? '');
  if (range) {
    const [, start, end, total] = range.map(Number);
    if (total === row.size_bytes && start <= end && end < total) {
      const unused = row.size_bytes - (end - start + 1);
      await refundBandwidth(db, monthKey, unused);
    }
  }

  const headers = new Headers();
  headers.set('Content-Type', fetched.contentType || row.mime_type);
  headers.set('Content-Disposition', 'inline');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'private, no-store');
  if (fetched.contentRange) headers.set('Content-Range', fetched.contentRange);
  if (fetched.acceptRanges) headers.set('Accept-Ranges', fetched.acceptRanges);
  if (typeof fetched.contentLength === 'number') headers.set('Content-Length', String(fetched.contentLength));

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

  const storage = resolveMediaStorage(context.env, row.r2_key);
  if (!storage.isConfigured()) {
    return errorResponse(503, 'MEDIA_NOT_CONFIGURED', 'Kho lưu trữ media chưa được cấu hình.');
  }
  try {
    await storage.delete(row.r2_key, row.media_kind === 'video' ? 'video' : 'image');
  } catch {
    return errorResponse(502, 'MEDIA_DELETE_FAILED', 'Không thể xác nhận tệp đã bị xóa.');
  }
  await db.prepare('DELETE FROM media_objects WHERE id = ?').bind(id).run();
  await logAudit(db, auth.user.id, 'media.delete', 'media', id);

  return json({ ok: true });
};
