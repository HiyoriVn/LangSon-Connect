import { logAudit, requireAuth } from '../../_lib/auth';
import { initialModerationStatus } from '../../_lib/community';
import { errorResponse, json, requireDb } from '../../_lib/http';
import {
  DEFAULT_GLOBAL_QUOTA_BYTES,
  DEFAULT_MONTHLY_BANDWIDTH_BYTES,
  DEFAULT_USER_QUOTA_BYTES,
  detectMediaSignature,
  extractMp4DurationSeconds,
  GLOBAL_PAUSE_THRESHOLD_RATIO,
  MAX_AVATAR_BYTES,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_DURATION_SECONDS,
} from '../../_lib/media';
import { consumeRateLimit } from '../../_lib/rateLimit';
import { MediaValidationError, resolveMediaStorage } from '../../_lib/mediaStorage';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async context => {
  const storage = resolveMediaStorage(context.env);
  if (!storage.isConfigured()) {
    return errorResponse(
      503,
      'MEDIA_NOT_CONFIGURED',
      'Tính năng tải ảnh và video cộng đồng hiện chưa khả dụng.',
    );
  }
  if (context.env.MEDIA_UPLOADS_PAUSED === 'true') {
    return errorResponse(
      503,
      'MEDIA_UPLOADS_PAUSED',
      'Hệ thống đang tạm ngưng tải lên ảnh/video mới để bảo vệ hạn mức miễn phí. Vui lòng thử lại sau.',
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

  const maxRequestBytes = MAX_VIDEO_BYTES + 64 * 1024;
  if (Number(context.request.headers.get('Content-Length')) > maxRequestBytes) {
    return errorResponse(413, 'REQUEST_TOO_LARGE', 'Dữ liệu tải lên vượt quá giới hạn.');
  }

  let form: FormData;
  try {
    const reader = context.request.body?.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let total = 0;
    if (reader) {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxRequestBytes) {
          void reader.cancel().catch(() => {});
          return errorResponse(413, 'REQUEST_TOO_LARGE', 'Dữ liệu tải lên vượt quá giới hạn.');
        }
        chunks.push(new Uint8Array(value));
      }
    }
    form = await new Response(new Blob(chunks), { headers: { 'Content-Type': contentType } }).formData();
  } catch {
    return errorResponse(400, 'INVALID_FORM_DATA', 'Không thể đọc dữ liệu tải lên.');
  }

  const file = form.get('file');
  if (!(file instanceof File)) {
    return errorResponse(400, 'FILE_REQUIRED', 'Thiếu tệp tải lên (trường file).');
  }
  const purpose = String(form.get('purpose') ?? 'attachment').trim().toLowerCase();
  const isAvatar = purpose === 'avatar';

  if (file.size <= 0) {
    return errorResponse(400, 'EMPTY_FILE', 'Tệp tải lên không có dữ liệu.');
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return errorResponse(413, 'FILE_TOO_LARGE', 'Tệp vượt quá giới hạn tối đa 5 MB.');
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

  if (file.type !== detected.mime) {
    return errorResponse(415, 'FILE_MIME_MISMATCH', 'Loại MIME không khớp với nội dung tệp.');
  }

  if (isAvatar) {
    if (detected.kind !== 'image') {
      return errorResponse(400, 'INVALID_AVATAR_TYPE', 'Ảnh đại diện chỉ chấp nhận định dạng JPEG, PNG hoặc WebP.');
    }
    if (bytes.byteLength > MAX_AVATAR_BYTES) {
      return errorResponse(413, 'AVATAR_TOO_LARGE', 'Ảnh đại diện vượt quá giới hạn 150 KB sau khi nén.');
    }
  } else if (detected.kind === 'image' && bytes.byteLength > MAX_IMAGE_BYTES) {
    return errorResponse(413, 'IMAGE_TOO_LARGE', 'Ảnh bài viết vượt quá giới hạn 500 KB sau khi nén.');
  }
  if (detected.kind === 'video') {
    const duration = extractMp4DurationSeconds(bytes);
    if (duration === null) {
      return errorResponse(400, 'VIDEO_DURATION_UNVERIFIED', 'Không thể xác minh thời lượng của video MP4 này.');
    }
    if (duration > MAX_VIDEO_DURATION_SECONDS) {
      return errorResponse(400, 'VIDEO_TOO_LONG', 'Video cộng đồng vượt quá thời lượng tối đa 60 giây.');
    }
    if (storage.name !== 'kv' && storage.name !== 'cloudinary') {
      return errorResponse(503, 'VIDEO_VALIDATION_UNAVAILABLE', 'Hiện chưa có dịch vụ xác minh video.');
    }
  }

  const userQuota = Number(context.env.MEDIA_USER_QUOTA_BYTES ?? DEFAULT_USER_QUOTA_BYTES) || DEFAULT_USER_QUOTA_BYTES;
  const globalQuota =
    Number(context.env.MEDIA_GLOBAL_QUOTA_BYTES ?? DEFAULT_GLOBAL_QUOTA_BYTES) || DEFAULT_GLOBAL_QUOTA_BYTES;
  const globalPauseLimit = Math.floor(globalQuota * GLOBAL_PAUSE_THRESHOLD_RATIO);
  const monthlyBwLimit =
    Number(context.env.MEDIA_MONTHLY_BANDWIDTH_BYTES ?? DEFAULT_MONTHLY_BANDWIDTH_BYTES) ||
    DEFAULT_MONTHLY_BANDWIDTH_BYTES;
  const monthKey = `media:bw:${new Date().toISOString().slice(0, 7)}`;

  const id = crypto.randomUUID();
  const initialKey = `uploads/${auth.user.id}/${id}.${detected.ext}`;
  const status = isAvatar ? 'approved' : initialModerationStatus(auth.user.role);
  // The existing schema allows unattached media. A self target marks an avatar candidate.
  const targetType = 'unattached';
  const nowIso = new Date().toISOString();

  const reservation = await db.prepare(
    `INSERT INTO media_upload_reservations (id, owner_id, size_bytes, created_at)
     SELECT ?1, ?2, ?3, ?4
     WHERE COALESCE((SELECT SUM(size_bytes) FROM media_objects WHERE owner_id = ?2), 0)
         + COALESCE((SELECT SUM(size_bytes) FROM media_upload_reservations WHERE owner_id = ?2), 0)
         + ?3 <= ?5
       AND COALESCE((SELECT SUM(size_bytes) FROM media_objects), 0)
         + COALESCE((SELECT SUM(size_bytes) FROM media_upload_reservations), 0) + ?3 <= ?6
       AND COALESCE((SELECT used FROM usage_quotas WHERE key = ?7), 0) < ?8
     RETURNING id`,
  ).bind(id, auth.user.id, bytes.byteLength, nowIso, userQuota, globalPauseLimit,
    monthKey, Math.floor(monthlyBwLimit * GLOBAL_PAUSE_THRESHOLD_RATIO)).first();
  if (!reservation) {
    return errorResponse(429, 'MEDIA_QUOTA_EXCEEDED', 'Đã chạm hạn mức tải ảnh/video. Vui lòng thử lại sau.');
  }

  const release = db.prepare('DELETE FROM media_upload_reservations WHERE id = ?').bind(id);
  let storageKey: string;
  try {
    const uploaded = await storage.upload({
      key: initialKey,
      bytes,
      mimeType: detected.mime,
      mediaKind: detected.kind,
      ownerId: auth.user.id,
      mediaId: id,
    });
    storageKey = uploaded.storageKey;
  } catch (error) {
    if (error instanceof MediaValidationError) {
      await release.run();
      return errorResponse(400, 'VIDEO_DURATION_UNVERIFIED', 'Không thể xác minh video đáp ứng giới hạn 60 giây.');
    }
    // Retain reservations with uncertain upstream outcomes for reconciliation.
    return errorResponse(502, 'MEDIA_UPLOAD_FAILED', 'Không thể xác nhận tệp đã được lưu.');
  }

  await db.batch([
    db.prepare(
      `INSERT INTO media_objects
       (id, owner_id, r2_key, mime_type, media_kind, size_bytes, target_type, target_id, moderation_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, auth.user.id, storageKey, detected.mime, detected.kind, bytes.byteLength, targetType,
      isAvatar ? auth.user.id : null, status, nowIso, nowIso),
    release,
  ]);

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
