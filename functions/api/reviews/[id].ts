import { logAudit, requireAuth } from '../../_lib/auth';
import { isModeratorRole } from '../../_lib/community';
import { errorResponse, json, requireDb } from '../../_lib/http';
import { resolveMediaStorage } from '../../_lib/mediaStorage';
import type { Env } from '../../_lib/types';

export const onRequestDelete: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const reviewId = typeof context.params.id === 'string' ? context.params.id.trim() : '';
  if (!reviewId) return errorResponse(400, 'INVALID_ID', 'Thiếu mã đánh giá.');

  const existing = await db
    .prepare('SELECT id, user_id FROM item_reviews WHERE id = ?')
    .bind(reviewId)
    .first<{ id: string; user_id: string }>();

  if (!existing) return errorResponse(404, 'REVIEW_NOT_FOUND', 'Không tìm thấy đánh giá.');

  if (existing.user_id !== auth.user.id && !isModeratorRole(auth.user.role)) {
    return errorResponse(403, 'FORBIDDEN', 'Bạn không có quyền xóa đánh giá này.');
  }

  const attached = await db
    .prepare("SELECT id, r2_key, media_kind FROM media_objects WHERE target_type = 'review' AND target_id = ?")
    .bind(reviewId)
    .all<{ id: string; r2_key: string; media_kind: string }>();

  await db.prepare('DELETE FROM item_reviews WHERE id = ?').bind(reviewId).run();
  let mediaCleanupPending = 0;
  for (const item of attached.results ?? []) {
    const storage = resolveMediaStorage(context.env, item.r2_key);
    if (!storage.isConfigured()) {
      mediaCleanupPending++;
      continue;
    }
    try {
      await storage.delete(item.r2_key, item.media_kind === 'video' ? 'video' : 'image');
      await db
        .prepare("DELETE FROM media_objects WHERE id = ? AND target_type = 'review' AND target_id = ?")
        .bind(item.id, reviewId)
        .run();
    } catch {
      mediaCleanupPending++;
    }
  }
  await logAudit(db, auth.user.id, 'review.delete', 'review', reviewId, { mediaCleanupPending });

  return json({ ok: true });
};
