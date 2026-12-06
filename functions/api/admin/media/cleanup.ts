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
  const rows = await db
    .prepare(
      `SELECT id, r2_key, media_kind FROM media_objects
       WHERE target_type = 'unattached' AND created_at < ?
       LIMIT 100`,
    )
    .bind(cutoffIso)
    .all<{ id: string; r2_key: string; media_kind: string }>();

  const targets = rows.results ?? [];
  for (const item of targets) {
    await db.prepare('DELETE FROM media_objects WHERE id = ?').bind(item.id).run();
    const storage = resolveMediaStorage(context.env, item.r2_key);
    if (storage.isConfigured()) {
      await storage.delete(item.r2_key, item.media_kind === 'video' ? 'video' : 'image').catch(() => {});
    }
  }

  await logAudit(db, auth.user.id, 'admin.media_cleanup', 'media', undefined, {
    deletedCount: targets.length,
  });

  return json({ ok: true, deletedCount: targets.length });
};
