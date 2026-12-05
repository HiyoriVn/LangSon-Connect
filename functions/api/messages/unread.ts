import { getSessionAuth } from '../../_lib/auth';
import { json, requireDb } from '../../_lib/http';
import { isMessagingEnabled } from '../../_lib/social';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const enabled = isMessagingEnabled(context.env);
  if (!enabled) {
    return json({ ok: true, enabled: false, unreadCount: 0 });
  }

  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await getSessionAuth(db, context.request);
  if (!auth) {
    return json({ ok: true, enabled: true, unreadCount: 0 });
  }

  const row = await db
    .prepare(
      `SELECT COUNT(*) AS count FROM direct_messages
       WHERE recipient_id = ? AND is_read = 0 AND moderation_status = 'active'`,
    )
    .bind(auth.user.id)
    .first<{ count: number }>();

  return json({
    ok: true,
    enabled: true,
    unreadCount: Number(row?.count ?? 0),
  });
};
