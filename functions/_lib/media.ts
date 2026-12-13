export const MAX_AVATAR_BYTES = 150 * 1024; // 150 KB compressed avatar cap (KV Free)
export const MAX_IMAGE_BYTES = 500 * 1024; // 500 KB compressed post/review image cap (KV Free)
export const MAX_VIDEO_BYTES = 5 * 1024 * 1024; // 5 MB community video cap (KV Free)
export const MAX_VIDEO_DURATION_SECONDS = 60; // 60s community video cap
export const DEFAULT_USER_QUOTA_BYTES = 20 * 1024 * 1024; // 20 MB per user
export const DEFAULT_GLOBAL_QUOTA_BYTES = 500 * 1024 * 1024; // 500 MB Production global cap (100 MB Preview in wrangler.toml)
export const GLOBAL_PAUSE_THRESHOLD_RATIO = 0.9; // Auto-pause new uploads at 90% capacity
export const DEFAULT_MONTHLY_BANDWIDTH_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB/month cap

export function parseByteRange(header: string, size: number): [number, number] | null {
  if (size <= 0) return null;
  const match = /^bytes=(\d{0,16})-(\d{0,16})$/i.exec(header.trim());
  if (!match || (!match[1] && !match[2])) return null;
  const first = Number(match[1]);
  const last = Number(match[2]);
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last)) return null;
  if (!match[1]) return last > 0 ? [Math.max(0, size - last), size - 1] : null;
  const end = match[2] ? Math.min(last, size - 1) : size - 1;
  return first <= end ? [first, end] : null;
}

export type AllowedMime = 'image/jpeg' | 'image/png' | 'image/webp' | 'video/mp4';

export interface MediaSummary {
  id: string;
  mediaKind: 'image' | 'video';
  mimeType: AllowedMime;
  sizeBytes: number;
  moderationStatus: string;
  url: string;
}

/**
 * Detects real file type from binary magic bytes (never trusts file extension or client MIME alone).
 * Rejects HTML, SVG, scripts, and executables.
 */
export function detectMediaSignature(bytes: Uint8Array): { mime: AllowedMime; kind: 'image' | 'video'; ext: string } | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', kind: 'image', ext: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: 'image/png', kind: 'image', ext: 'png' };
  }

  // WebP: RIFF .... WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: 'image/webp', kind: 'image', ext: 'webp' };
  }

  // MP4 ISO Base Media: bytes[4..7] === 'ftyp'
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    return { mime: 'video/mp4', kind: 'video', ext: 'mp4' };
  }

  return null;
}

/** Checks the structure and declared movie duration of an unfragmented MP4. */
export function extractMp4DurationSeconds(bytes: Uint8Array): number | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  function* boxes(start: number, end: number) {
    let boxCount = 0;
    for (let offset = start; offset < end;) {
      if (++boxCount > 4096 || end - offset < 8) throw new RangeError();
      const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
      let size = view.getUint32(offset);
      let header = 8;
      if (size === 1) {
        if (end - offset < 16) throw new RangeError();
        size = Number(view.getBigUint64(offset + 8));
        header = 16;
      } else if (size === 0) {
        size = end - offset;
      }
      if (size < header || size > end - offset) throw new RangeError();
      yield { type, body: offset + header, end: offset + size };
      offset += size;
    }
  }

  try {
    const top = [...boxes(0, bytes.length)];
    if (top[0]?.type !== 'ftyp' || top[0].end - top[0].body < 8 ||
        top.some(box => box.type === 'moof') ||
        !top.some(box => box.type === 'mdat' && box.end > box.body)) return null;
    const movies = top.filter(box => box.type === 'moov');
    if (movies.length !== 1) return null;
    const children = [...boxes(movies[0].body, movies[0].end)];
    if (children.some(box => box.type === 'mvex') || !children.some(box => box.type === 'trak')) return null;
    const headers = children.filter(box => box.type === 'mvhd');
    if (headers.length !== 1) return null;
    const { body, end } = headers[0];
    const version = bytes[body];
    if (version !== 0 && version !== 1) return null;
    if (end - body < (version === 0 ? 100 : 112)) return null;
    const timescale = view.getUint32(body + (version === 0 ? 12 : 20));
    const duration = version === 0 ? view.getUint32(body + 16) : Number(view.getBigUint64(body + 24));
    return timescale > 0 && Number.isSafeInteger(duration) && duration > 0 ? duration / timescale : null;
  } catch {
    return null;
  }
}

export async function attachMediaToTarget(
  db: D1Database,
  ownerId: string,
  mediaIds: string[],
  targetType: 'post' | 'review',
  targetId: string,
  moderationStatus: string,
): Promise<{ ok: boolean; error?: string }> {
  const uniqueIds = [...new Set(mediaIds.map(id => id.trim()).filter(Boolean))].slice(0, 4);
  if (uniqueIds.length === 0) return { ok: true };

  const nowIso = new Date().toISOString();
  for (const mediaId of uniqueIds) {
    const row = await db
      .prepare('SELECT id, owner_id, target_type, target_id, moderation_status FROM media_objects WHERE id = ? LIMIT 1')
      .bind(mediaId)
      .first<{ id: string; owner_id: string; target_type: string; target_id: string | null; moderation_status: string }>();

    if (!row || row.moderation_status === 'hidden') {
      return { ok: false, error: 'Tệp media đính kèm không tồn tại hoặc không còn sử dụng được.' };
    }
    if (row.owner_id !== ownerId) {
      return { ok: false, error: 'Bạn không có quyền đính kèm tệp media của người khác.' };
    }
    if (row.target_id && row.target_id !== targetId) {
      return { ok: false, error: 'Tệp media đã được gắn với nội dung khác.' };
    }

    const attached = await db
      .prepare(
        `UPDATE media_objects
         SET target_type = ?, target_id = ?, moderation_status = ?, updated_at = ?
         WHERE id = ? AND owner_id = ? AND moderation_status <> 'hidden'
           AND (target_id IS NULL OR (target_type = ? AND target_id = ?))
         RETURNING id`,
      )
      .bind(targetType, targetId, moderationStatus, nowIso, mediaId, ownerId, targetType, targetId)
      .first();
    if (!attached) {
      return { ok: false, error: 'Tệp media không còn có thể đính kèm.' };
    }
  }
  return { ok: true };
}

export async function getMediaByTargets(
  db: D1Database,
  targetType: 'post' | 'review',
  targetIds: string[],
  viewerId: string,
  isMod: boolean,
): Promise<Map<string, MediaSummary[]>> {
  const map = new Map<string, MediaSummary[]>();
  if (targetIds.length === 0) return map;

  const placeholders = targetIds.map(() => '?').join(', ');
  const rows = await db
    .prepare(
      `SELECT id, owner_id, target_id, media_kind, mime_type, size_bytes, moderation_status
       FROM media_objects
       WHERE target_type = ? AND target_id IN (${placeholders})
       ORDER BY created_at ASC`,
    )
    .bind(targetType, ...targetIds)
    .all<{
      id: string;
      owner_id: string;
      target_id: string;
      media_kind: 'image' | 'video';
      mime_type: AllowedMime;
      size_bytes: number;
      moderation_status: string;
    }>();

  for (const row of rows.results ?? []) {
    const canSee = row.moderation_status === 'approved' || row.owner_id === viewerId || isMod;
    if (!canSee) continue;
    const list = map.get(row.target_id) ?? [];
    list.push({
      id: row.id,
      mediaKind: row.media_kind,
      mimeType: row.mime_type,
      sizeBytes: Number(row.size_bytes),
      moderationStatus: row.moderation_status,
      url: `/api/media/${encodeURIComponent(row.id)}`,
    });
    map.set(row.target_id, list);
  }

  return map;
}
