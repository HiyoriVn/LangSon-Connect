import { requireAuth } from '../../_lib/auth';
import { json, requireDb } from '../../_lib/http';
import type { Env, UserRole } from '../../_lib/types';

interface FriendUserRow {
  friendship_id: string;
  user_id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
}

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const uid = auth.user.id;

  const [friendsRows, incomingRows, outgoingRows, blockedRows] = await Promise.all([
    db
      .prepare(
        `SELECT f.id AS friendship_id, u.id AS user_id, u.username, u.display_name, u.avatar_url, u.role, f.updated_at AS created_at
         FROM friendships f
         INNER JOIN users u ON u.id = CASE WHEN f.requester_id = ? THEN f.addressee_id ELSE f.requester_id END
         WHERE (f.requester_id = ? OR f.addressee_id = ?) AND f.status = 'accepted' AND u.status = 'active'
         ORDER BY u.display_name ASC`,
      )
      .bind(uid, uid, uid)
      .all<FriendUserRow>(),
    db
      .prepare(
        `SELECT f.id AS friendship_id, u.id AS user_id, u.username, u.display_name, u.avatar_url, u.role, f.created_at
         FROM friendships f
         INNER JOIN users u ON u.id = f.requester_id
         WHERE f.addressee_id = ? AND f.status = 'pending' AND u.status = 'active'
         ORDER BY f.created_at DESC`,
      )
      .bind(uid)
      .all<FriendUserRow>(),
    db
      .prepare(
        `SELECT f.id AS friendship_id, u.id AS user_id, u.username, u.display_name, u.avatar_url, u.role, f.created_at
         FROM friendships f
         INNER JOIN users u ON u.id = f.addressee_id
         WHERE f.requester_id = ? AND f.status = 'pending' AND u.status = 'active'
         ORDER BY f.created_at DESC`,
      )
      .bind(uid)
      .all<FriendUserRow>(),
    db
      .prepare(
        `SELECT u.id AS user_id, u.username, u.display_name, u.avatar_url, b.created_at
         FROM user_blocks b
         INNER JOIN users u ON u.id = b.blocked_id
         WHERE b.blocker_id = ?
         ORDER BY b.created_at DESC`,
      )
      .bind(uid)
      .all<{
        user_id: string;
        username: string;
        display_name: string;
        avatar_url: string | null;
        created_at: string;
      }>(),
  ]);

  const mapFriend = (r: FriendUserRow) => ({
    requestId: r.friendship_id,
    userId: r.user_id,
    username: r.username,
    displayName: r.display_name,
    avatarUrl: r.avatar_url,
    role: r.role,
    since: r.created_at,
  });

  return json({
    ok: true,
    friends: (friendsRows.results ?? []).map(mapFriend),
    incomingRequests: (incomingRows.results ?? []).map(mapFriend),
    outgoingRequests: (outgoingRows.results ?? []).map(mapFriend),
    blockedUsers: (blockedRows.results ?? []).map(b => ({
      userId: b.user_id,
      username: b.username,
      displayName: b.display_name,
      avatarUrl: b.avatar_url,
      blockedAt: b.created_at,
    })),
  });
};
