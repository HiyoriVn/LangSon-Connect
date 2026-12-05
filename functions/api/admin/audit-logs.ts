import { requireRole } from '../../_lib/auth';
import { parsePagination } from '../../_lib/community';
import { json, requireDb } from '../../_lib/http';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'moderator']);
  if (auth instanceof Response) return auth;

  const { page, limit, offset } = parsePagination(new URL(context.request.url), 30, 100);

  const countRow = await db.prepare('SELECT COUNT(*) AS total FROM audit_logs').first<{ total: number }>();
  const rows = await db
    .prepare(
      `SELECT a.id, a.actor_id, a.action, a.target_type, a.target_id, a.meta, a.created_at,
              u.username AS actor_username, u.role AS actor_role
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.actor_id
       ORDER BY a.created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .bind(limit, offset)
    .all();

  const total = Number(countRow?.total ?? 0);
  return json({
    ok: true,
    logs: rows.results ?? [],
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
};
