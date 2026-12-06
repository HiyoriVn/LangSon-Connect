import { getSessionAuth } from '../../_lib/auth';
import { json, requireDb } from '../../_lib/http';
import { canUseMessaging, isMessagingEnabled } from '../../_lib/social';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const enabled = isMessagingEnabled(context.env);
  if (!enabled) {
    return json({ ok: true, enabled: false, unreadCount: 0 });
  }

  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await getSessionAuth(db, context.request);
  if (!auth || !(await canUseMessaging(db, auth.user.id))) {
    return json({ ok: true, enabled: false, unreadCount: 0 });
  }

  const row = await db
    .prepare(
      `SELECT COUNT(*) AS count FROM direct_messages m
       JOIN conversations c ON c.id = m.conversation_id
       JOIN friendships f ON f.pair_key = c.pair_key AND f.status = 'accepted'
       JOIN preview_messaging_access a ON a.user_id = m.sender_id
       JOIN users u ON u.id = m.sender_id AND u.status = 'active'
       WHERE m.recipient_id = ? AND m.is_read = 0 AND m.moderation_status = 'active'
         AND NOT EXISTS (SELECT 1 FROM user_blocks b
           WHERE (b.blocker_id = m.sender_id AND b.blocked_id = m.recipient_id)
              OR (b.blocked_id = m.sender_id AND b.blocker_id = m.recipient_id))`,
    )
    .bind(auth.user.id)
    .first<{ count: number }>();

  return json({
    ok: true,
    enabled: true,
    unreadCount: Number(row?.count ?? 0),
  });
};
