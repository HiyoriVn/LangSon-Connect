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
  const purpose = String(form.get('purpose') ?? 'attachment').trim().toLowerCase();
  const isAvatar = purpose === 'avatar';
  const durationRaw = form.get('durationSec');
  const durationSec = durationRaw !== null ? Number(durationRaw) : null;

  if (file.size <= 0) {
    return errorResponse(400, 'EMPTY_FILE', 'Tệp tải lên không có dữ liệu.');
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return errorResponse(413, 'FILE_TOO_LARGE', 'Tệp vượt quá giới hạn tối đa 10 MB.');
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

  if (isAvatar) {
    if (detected.kind !== 'image') {
      return errorResponse(400, 'INVALID_AVATAR_TYPE', 'Ảnh đại diện chỉ chấp nhận định dạng JPEG, PNG hoặc WebP.');
    }
    if (bytes.byteLength > MAX_AVATAR_BYTES) {
      return errorResponse(413, 'AVATAR_TOO_LARGE', 'Ảnh đại diện vượt quá giới hạn 300 KB sau khi nén.');
    }
  } else if (detected.kind === 'image' && bytes.byteLength > MAX_IMAGE_BYTES) {
    return errorResponse(413, 'IMAGE_TOO_LARGE', 'Ảnh bài viết vượt quá giới hạn 1 MB sau khi nén.');
  }
  if (detected.kind === 'video') {
    if (bytes.byteLength > MAX_VIDEO_BYTES) {
      return errorResponse(413, 'VIDEO_TOO_LARGE', 'Video cộng đồng vượt quá giới hạn 10 MB.');
    }
    const parsedDuration = extractMp4DurationSeconds(bytes);
    const effectiveDuration = parsedDuration ?? durationSec;
    if (effectiveDuration !== null && Number.isFinite(effectiveDuration) && effectiveDuration > MAX_VIDEO_DURATION_SECONDS) {
      return errorResponse(400, 'VIDEO_TOO_LONG', 'Video cộng đồng vượt quá thời lượng tối đa 60 giây.');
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

  const [userUsedRow, globalUsedRow, bwUsedRow] = await Promise.all([
    db.prepare('SELECT COALESCE(SUM(size_bytes), 0) AS total FROM media_objects WHERE owner_id = ?')
      .bind(auth.user.id)
      .first<{ total: number }>(),
    db.prepare('SELECT COALESCE(SUM(size_bytes), 0) AS total FROM media_objects').first<{ total: number }>(),
    db.prepare('SELECT used FROM usage_quotas WHERE key = ?').bind(monthKey).first<{ used: number }>(),
  ]);

  if (Number(userUsedRow?.total ?? 0) + bytes.byteLength > userQuota) {
    return errorResponse(
      413,
      'USER_STORAGE_QUOTA_EXCEEDED',
      'Tài khoản của bạn đã vượt hạn mức dung lượng lưu trữ ảnh/video.',
    );
  }
  if (Number(globalUsedRow?.total ?? 0) + bytes.byteLength > globalPauseLimit) {
    return errorResponse(
      507,
      'GLOBAL_STORAGE_QUOTA_EXCEEDED',
      'Hệ thống lưu trữ đang gần chạm hạn mức miễn phí nên tạm ngưng tải lên mới. Vui lòng thử lại sau.',
    );
  }
  if (Number(bwUsedRow?.used ?? 0) >= Math.floor(monthlyBwLimit * GLOBAL_PAUSE_THRESHOLD_RATIO)) {
    return errorResponse(
      503,
      'MEDIA_BANDWIDTH_PAUSED',
      'Băng thông đa phương tiện trong tháng đang gần chạm hạn mức miễn phí nên tạm ngưng tải lên mới.',
    );
  }

  const id = crypto.randomUUID();
  const initialKey = `uploads/${auth.user.id}/${id}.${detected.ext}`;
  const status = isAvatar ? 'approved' : initialModerationStatus(auth.user.role);
  const targetType = isAvatar ? 'avatar' : 'unattached';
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
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, auth.user.id, storageKey, detected.mime, detected.kind, bytes.byteLength, targetType, isAvatar ? auth.user.id : null, status, nowIso, nowIso)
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
