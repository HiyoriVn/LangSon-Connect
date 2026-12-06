import { logAudit, requireAuth } from '../../_lib/auth';
import { initialModerationStatus } from '../../_lib/community';
import { errorResponse, json, requireDb } from '../../_lib/http';
import {
  DEFAULT_GLOBAL_QUOTA_BYTES,
  DEFAULT_USER_QUOTA_BYTES,
  detectMediaSignature,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
} from '../../_lib/media';
import { consumeRateLimit } from '../../_lib/rateLimit';
import { resolveMediaStorage } from '../../_lib/mediaStorage';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async context => {
  const storage = resolveMediaStorage(context.env);
  if (!storage.isConfigured()) {
    return errorResponse(
      503,
      'MEDIA_NOT_CONFIGURED',
      'Dịch vụ lưu trữ ảnh/video (Cloudinary / R2) chưa được cấu hình trên môi trường này.',
    );
  }

  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const rate = await consumeRateLimit(db, `media:upload:${auth.user.id}`, 15, 15 * 60, 10 * 60);
  if (!rate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Bạn tải tệp quá nhanh. Vui lòng chờ vài phút rồi thử lại.',
      { retryAfter: rate.retryAfter },
      { 'Retry-After': String(rate.retryAfter) },
    );
  }

  const contentType = context.request.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().includes('multipart/form-data')) {
    return errorResponse(415, 'UNSUPPORTED_MEDIA_TYPE', 'Tải tệp phải sử dụng định dạng multipart/form-data.');
  }

  let form: FormData;
  try {
    form = await context.request.formData();
  } catch {
    return errorResponse(400, 'INVALID_FORM_DATA', 'Không thể đọc dữ liệu tải lên.');
  }

  const file = form.get('file');
  if (!(file instanceof File)) {
    return errorResponse(400, 'FILE_REQUIRED', 'Thiếu tệp tải lên (trường file).');
  }

  if (file.size <= 0) {
    return errorResponse(400, 'EMPTY_FILE', 'Tệp tải lên không có dữ liệu.');
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return errorResponse(413, 'FILE_TOO_LARGE', 'Tệp vượt quá giới hạn tối đa 20 MB.');
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const detected = detectMediaSignature(bytes);

  if (!detected) {
    return errorResponse(
      400,
      'INVALID_FILE_SIGNATURE',
      'Định dạng tệp không hợp lệ. Chỉ chấp nhận ảnh JPEG, PNG, WebP hoặc video MP4 thực tế.',
    );
  }

  if (detected.kind === 'image' && bytes.byteLength > MAX_IMAGE_BYTES) {
    return errorResponse(413, 'IMAGE_TOO_LARGE', 'Ảnh vượt quá giới hạn 5 MB.');
  }
  if (detected.kind === 'video' && bytes.byteLength > MAX_VIDEO_BYTES) {
    return errorResponse(413, 'VIDEO_TOO_LARGE', 'Video vượt quá giới hạn 20 MB.');
  }

  const userQuota = Number(context.env.MEDIA_USER_QUOTA_BYTES ?? DEFAULT_USER_QUOTA_BYTES) || DEFAULT_USER_QUOTA_BYTES;
  const globalQuota =
    Number(context.env.MEDIA_GLOBAL_QUOTA_BYTES ?? DEFAULT_GLOBAL_QUOTA_BYTES) || DEFAULT_GLOBAL_QUOTA_BYTES;

  const [userUsedRow, globalUsedRow] = await Promise.all([
    db.prepare('SELECT COALESCE(SUM(size_bytes), 0) AS total FROM media_objects WHERE owner_id = ?')
      .bind(auth.user.id)
      .first<{ total: number }>(),
    db.prepare('SELECT COALESCE(SUM(size_bytes), 0) AS total FROM media_objects').first<{ total: number }>(),
  ]);

  if (Number(userUsedRow?.total ?? 0) + bytes.byteLength > userQuota) {
    return errorResponse(
      413,
      'USER_STORAGE_QUOTA_EXCEEDED',
      'Tài khoản của bạn đã vượt hạn mức dung lượng lưu trữ ảnh/video.',
    );
  }
  if (Number(globalUsedRow?.total ?? 0) + bytes.byteLength > globalQuota) {
    return errorResponse(
      507,
      'GLOBAL_STORAGE_QUOTA_EXCEEDED',
      'Hệ thống lưu trữ đang chạm hạn mức dung lượng. Vui lòng thử lại sau.',
    );
  }

  const id = crypto.randomUUID();
  const initialKey = `uploads/${auth.user.id}/${id}.${detected.ext}`;
  const status = initialModerationStatus(auth.user.role);
  const nowIso = new Date().toISOString();

  const uploaded = await storage.upload({
    key: initialKey,
    bytes,
    mimeType: detected.mime,
    mediaKind: detected.kind,
    ownerId: auth.user.id,
    mediaId: id,
  });
  const storageKey = uploaded.storageKey;

  try {
    await db
      .prepare(
        `INSERT INTO media_objects
         (id, owner_id, r2_key, mime_type, media_kind, size_bytes, target_type, target_id, moderation_status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'unattached', NULL, ?, ?, ?)`,
      )
      .bind(id, auth.user.id, storageKey, detected.mime, detected.kind, bytes.byteLength, status, nowIso, nowIso)
      .run();
  } catch (err) {
    // Roll back stored object if D1 metadata insert fails to maintain consistency
    await storage.delete(storageKey, detected.kind).catch(() => {});
    throw err;
  }

  await logAudit(db, auth.user.id, 'media.upload', 'media', id, {
    provider: storage.name,
    mime: detected.mime,
    sizeBytes: bytes.byteLength,
    status,
  });

  return json(
    {
      ok: true,
      media: {
        id,
        mediaKind: detected.kind,
        mimeType: detected.mime,
        sizeBytes: bytes.byteLength,
        moderationStatus: status,
        url: `/api/media/${encodeURIComponent(id)}`,
      },
    },
    { status: 201 },
  );
};
