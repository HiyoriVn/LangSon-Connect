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
      `SELECT id, username, phone, phone_verified, password_hash, role, status,
              display_name, bio, avatar_url, created_at, updated_at
       FROM users
       ORDER BY created_at DESC
       LIMIT 100`,
    )
    .all<DbUser>();

  return json({
    ok: true,
    users: (rows.results ?? []).map(row => {
      const pub = toPublicUser(row);
      return {
        ...pub,
        phone: pub.phone.length >= 7 ? `${pub.phone.slice(0, 3)}****${pub.phone.slice(-3)}` : '***',
      };
    }),
  });
};
