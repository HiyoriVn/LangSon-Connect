import { requireAuth } from '../../_lib/auth';
import { errorResponse, json, requireDb } from '../../_lib/http';
import { canUseMessaging, isMessagingEnabled } from '../../_lib/social';
import type { Env, UserRole } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  if (!isMessagingEnabled(context.env)) {
    return errorResponse(
      403,
      'MESSAGING_DISABLED',
      'Tính năng nhắn tin riêng hiện đang tắt theo mặc định để bảo vệ người dùng nhỏ tuổi.',
    );
  }

  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;
  if (!(await canUseMessaging(db, auth.user.id))) {
    return errorResponse(403, 'MESSAGING_NOT_INVITED', 'Tin nhắn riêng hiện dành cho tài khoản được mời dùng thử.');
  }

  const uid = auth.user.id;
  const rows = await db
    .prepare(
      `SELECT
         c.id, c.last_message_at,
         u.id AS peer_id, u.username AS peer_username, u.display_name AS peer_display_name,
         u.avatar_url AS peer_avatar_url, u.role AS peer_role,
         (SELECT content FROM direct_messages m WHERE m.conversation_id = c.id AND m.moderation_status = 'active' ORDER BY m.created_at DESC LIMIT 1) AS last_content,
         (SELECT COUNT(*) FROM direct_messages m WHERE m.conversation_id = c.id AND m.recipient_id = ? AND m.is_read = 0 AND m.moderation_status = 'active') AS unread_count
       FROM conversations c
       INNER JOIN users u ON u.id = CASE WHEN c.user_a = ? THEN c.user_b ELSE c.user_a END
       WHERE (c.user_a = ? OR c.user_b = ?)
         AND u.status = 'active'
         AND EXISTS (SELECT 1 FROM direct_messages m WHERE m.conversation_id = c.id)
         AND EXISTS (SELECT 1 FROM preview_messaging_access a WHERE a.user_id = u.id)
         AND EXISTS (SELECT 1 FROM friendships f WHERE f.pair_key = c.pair_key AND f.status = 'accepted')
         AND NOT EXISTS (
           SELECT 1 FROM user_blocks b
           WHERE (b.blocker_id = ? AND b.blocked_id = u.id) OR (b.blocker_id = u.id AND b.blocked_id = ?)
         )
       ORDER BY c.last_message_at DESC
       LIMIT 50`,
    )
    .bind(uid, uid, uid, uid, uid, uid)
    .all<{
      id: string;
      last_message_at: string;
      peer_id: string;
      peer_username: string;
      peer_display_name: string;
      peer_avatar_url: string | null;
      peer_role: UserRole;
      last_content: string | null;
      unread_count: number;
    }>();

  return json({
    ok: true,
    conversations: (rows.results ?? []).map(r => ({
      id: r.id,
      lastMessageAt: r.last_message_at,
      lastMessage: r.last_content ? r.last_content.slice(0, 120) : '',
      unreadCount: Number(r.unread_count ?? 0),
      peer: {
        userId: r.peer_id,
        username: r.peer_username,
        displayName: r.peer_display_name,
        avatarUrl: r.peer_avatar_url,
        role: r.peer_role,
      },
    })),
  });
};
