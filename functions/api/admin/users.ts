import { requireRole, toPublicUser } from '../../_lib/auth';
import { json, requireDb } from '../../_lib/http';
import type { DbUser, Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin']);
  if (auth instanceof Response) return auth;

  const rows = await db
    .prepare(
      `SELECT u.id, u.username, u.phone, u.phone_verified, u.password_hash, u.role, u.status,
              u.display_name, u.bio, u.avatar_url, u.created_at, u.updated_at,
              CASE WHEN pma.user_id IS NOT NULL THEN 1 ELSE 0 END AS has_messaging_access
       FROM users u
       LEFT JOIN preview_messaging_access pma ON pma.user_id = u.id
       ORDER BY u.created_at DESC
       LIMIT 100`,
    )
    .all<DbUser & { has_messaging_access: number }>();

  return json({
    ok: true,
    users: (rows.results ?? []).map(row => {
      const pub = toPublicUser(row);
      return {
        ...pub,
        phone: pub.phone.length >= 7 ? `${pub.phone.slice(0, 3)}****${pub.phone.slice(-3)}` : '***',
        hasMessagingAccess: row.has_messaging_access === 1,
      };
    }),
  });
};
