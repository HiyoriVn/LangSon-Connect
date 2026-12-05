import { requireAuth } from '../_lib/auth';
import { errorResponse, json, parseJsonBody, requireDb } from '../_lib/http';
import type { Env } from '../_lib/types';

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: number;
  created_at: string;
}

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const rows = await db
    .prepare(
      `SELECT id, type, title, message, link, is_read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 30`,
    )
    .bind(auth.user.id)
    .all<NotificationRow>();

  const unreadRow = await db
    .prepare('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0')
    .bind(auth.user.id)
    .first<{ count: number }>();

  return json({
    ok: true,
    unreadCount: Number(unreadRow?.count ?? 0),
    notifications: (rows.results ?? []).map(row => ({
      id: row.id,
      type: row.type,
      title: row.title,
      message: row.message,
      link: row.link,
      isRead: row.is_read === 1,
      createdAt: row.created_at,
    })),
  });
};

export const onRequestPatch: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<{ id?: unknown; all?: unknown }>(context.request, 4 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  if (body.all === true) {
    await db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').bind(auth.user.id).run();
    return json({ ok: true });
  }

  if (typeof body.id === 'string' && body.id.trim()) {
    await db
      .prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?')
      .bind(body.id.trim(), auth.user.id)
      .run();
    return json({ ok: true });
  }

  return errorResponse(400, 'INVALID_INPUT', 'Cần cung cấp mã thông báo hoặc all: true.');
};
