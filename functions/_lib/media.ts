export const MAX_AVATAR_BYTES = 300 * 1024; // 300 KB compressed avatar cap
export const MAX_IMAGE_BYTES = 1 * 1024 * 1024; // 1 MB compressed post/review image cap
export const MAX_VIDEO_BYTES = 10 * 1024 * 1024; // 10 MB community video cap
export const MAX_VIDEO_DURATION_SECONDS = 60; // 60s community video cap
export const DEFAULT_USER_QUOTA_BYTES = 20 * 1024 * 1024; // 20 MB per user
export const DEFAULT_GLOBAL_QUOTA_BYTES = 500 * 1024 * 1024; // 500 MB global zero-cost cap
export const GLOBAL_PAUSE_THRESHOLD_RATIO = 0.9; // Auto-pause new uploads at 90% capacity
export const DEFAULT_MONTHLY_BANDWIDTH_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB/month cap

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

/**
 * Parses MP4 binary container to locate the `mvhd` box inside `moov` and extract real duration in seconds.
 * Prevents client-side spoofing of `durationSec` on community video uploads.
 */
export function extractMp4DurationSeconds(bytes: Uint8Array): number | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const len = bytes.byteLength;
  const readType = (offset: number) =>
    String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);

  function scanBoxes(start: number, end: number, depth: number): number | null {
    if (depth > 3) return null;
    let offset = start;
    while (offset + 8 <= end) {
      let size = view.getUint32(offset, false);
      const type = readType(offset + 4);
      let headerSize = 8;
      if (size === 1 && offset + 16 <= end) {
        size = Number(view.getBigUint64(offset + 8, false));
        headerSize = 16;
      } else if (size === 0) {
        size = end - offset;
      }
      if (size < headerSize || offset + size > end) break;

      if (type === 'mvhd') {
        const body = offset + headerSize;
        if (body + 20 <= offset + size) {
          const version = bytes[body];
          if (version === 0 && body + 20 <= offset + size) {
            const timescale = view.getUint32(body + 12, false);
            const duration = view.getUint32(body + 16, false);
            if (timescale > 0) return duration / timescale;
          } else if (version === 1 && body + 32 <= offset + size) {
            const timescale = view.getUint32(body + 20, false);
            const duration = Number(view.getBigUint64(body + 24, false));
            if (timescale > 0) return duration / timescale;
          }
        }
        return null;
      }
      if (type === 'moov') {
        const found = scanBoxes(offset + headerSize, offset + size, depth + 1);
        if (found !== null) return found;
      }
      offset += size;
    }
    return null;
  }

  return scanBoxes(0, len, 0);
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
      .prepare('SELECT id, owner_id, target_type, target_id FROM media_objects WHERE id = ? LIMIT 1')
      .bind(mediaId)
      .first<{ id: string; owner_id: string; target_type: string; target_id: string | null }>();

    if (!row) {
      return { ok: false, error: 'Tệp media đính kèm không tồn tại.' };
    }
    if (row.owner_id !== ownerId) {
      return { ok: false, error: 'Bạn không có quyền đính kèm tệp media của người khác.' };
    }
    if (row.target_id && row.target_id !== targetId) {
      return { ok: false, error: 'Tệp media đã được gắn với nội dung khác.' };
    }

    await db
      .prepare(
        `UPDATE media_objects
         SET target_type = ?, target_id = ?, moderation_status = ?, updated_at = ?
         WHERE id = ?`,
      )
      .bind(targetType, targetId, moderationStatus, nowIso, mediaId)
      .run();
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
