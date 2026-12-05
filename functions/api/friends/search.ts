import { requireAuth } from '../../_lib/auth';
import { errorResponse, json, requireDb } from '../../_lib/http';
import type { Env, UserRole } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const q = (new URL(context.request.url).searchParams.get('q') ?? '').trim();
  if (q.length < 2 || q.length > 50) {
    return errorResponse(400, 'INVALID_QUERY', 'Nhập từ 2 đến 50 ký tự (username hoặc tên hiển thị).');
  }

  // Never allow searching by phone number (privacy protection)
  if (/^\+?\d[\d\s.-]{6,}$/.test(q)) {
    return errorResponse(
      400,
      'PHONE_SEARCH_DISABLED',
      'Không hỗ trợ tìm kiếm bằng số điện thoại để bảo vệ quyền riêng tư. Hãy tìm theo username hoặc tên hiển thị.',
    );
  }

  const pattern = `%${q.toLowerCase()}%`;
  const uid = auth.user.id;

  const rows = await db
    .prepare(
      `SELECT u.id, u.username, u.display_name, u.avatar_url, u.role,
              f.status AS friendship_status, f.requester_id
       FROM users u
       LEFT JOIN friendships f
         ON f.pair_key = CASE WHEN u.id < ? THEN u.id || ':' || ? ELSE ? || ':' || u.id END
       WHERE u.id != ?
         AND u.status = 'active'
         AND (LOWER(u.username) LIKE ? OR LOWER(u.display_name) LIKE ?)
         AND NOT EXISTS (
           SELECT 1 FROM user_blocks b
           WHERE (b.blocker_id = ? AND b.blocked_id = u.id) OR (b.blocker_id = u.id AND b.blocked_id = ?)
         )
       ORDER BY u.display_name ASC
       LIMIT 20`,
    )
    .bind(uid, uid, uid, uid, pattern, pattern, uid, uid)
    .all<{
      id: string;
      username: string;
      display_name: string;
      avatar_url: string | null;
      role: UserRole;
      friendship_status: string | null;
      requester_id: string | null;
    }>();

  return json({
    ok: true,
    users: (rows.results ?? []).map(u => ({
      userId: u.id,
      username: u.username,
      displayName: u.display_name,
      avatarUrl: u.avatar_url,
      role: u.role,
      relationship:
        u.friendship_status === 'accepted'
          ? 'friend'
          : u.friendship_status === 'pending'
            ? u.requester_id === uid
              ? 'outgoing'
              : 'incoming'
            : 'none',
    })),
  });
};
