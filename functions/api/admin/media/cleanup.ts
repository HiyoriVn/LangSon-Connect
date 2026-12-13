import { logAudit, requireRole } from '../../../_lib/auth';
import { json, requireDb } from '../../../_lib/http';
import { resolveMediaStorage } from '../../../_lib/mediaStorage';
import type { Env } from '../../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'moderator']);
  if (auth instanceof Response) return auth;

  const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const staleReservationIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const rows = await db
    .prepare(
      `SELECT id, r2_key, media_kind FROM media_objects
       WHERE (target_type = 'unattached' AND created_at < ?
             AND NOT EXISTS (SELECT 1 FROM users WHERE avatar_url = '/api/media/' || media_objects.id))
          OR (target_type = 'post' AND NOT EXISTS (
            SELECT 1 FROM community_posts WHERE id = media_objects.target_id
          ))
          OR (target_type = 'review' AND NOT EXISTS (
            SELECT 1 FROM item_reviews WHERE id = media_objects.target_id
          ))
       LIMIT 100`,
    )
    .bind(cutoffIso)
    .all<{ id: string; r2_key: string; media_kind: string }>();

  const targets = rows.results ?? [];
  let deletedCount = 0;
  for (const item of targets) {
    const storage = resolveMediaStorage(context.env, item.r2_key);
    if (!storage.isConfigured()) continue;
    const claimed = await db.prepare(
      `UPDATE media_objects SET moderation_status = 'hidden' WHERE id = ?
       AND ((target_type = 'unattached' AND created_at < ?
             AND NOT EXISTS (SELECT 1 FROM users WHERE avatar_url = '/api/media/' || media_objects.id))
         OR (target_type = 'post' AND NOT EXISTS (
           SELECT 1 FROM community_posts WHERE id = media_objects.target_id
         ))
         OR (target_type = 'review' AND NOT EXISTS (
           SELECT 1 FROM item_reviews WHERE id = media_objects.target_id
         )))
       RETURNING id`,
    ).bind(item.id, cutoffIso).first();
    if (!claimed) continue;
    try {
      await storage.delete(item.r2_key, item.media_kind === 'video' ? 'video' : 'image');
      const removed = await db.prepare('DELETE FROM media_objects WHERE id = ?').bind(item.id).run();
      deletedCount += removed.meta.changes;
    } catch {
      // Keep the hidden record for retry after an upstream failure.
    }
  }

  const releasedRes = await db
    .prepare('DELETE FROM media_upload_reservations WHERE created_at < ?')
    .bind(staleReservationIso)
    .run()
    .catch(() => ({ meta: { changes: 0 } }));
  const releasedReservations = Number(releasedRes.meta?.changes ?? 0);

  const pendingCount = targets.length - deletedCount;
  await logAudit(db, auth.user.id, 'admin.media_cleanup', 'media', undefined, {
    deletedCount,
    pendingCount,
    releasedReservations,
  });
  return json({ ok: true, deletedCount, pendingCount, releasedReservations });
};
