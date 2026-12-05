import { logAudit, requireRole } from '../../../_lib/auth';
import { LESSON_CATEGORIES, sanitizeText, validateSlugId } from '../../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../../_lib/http';
import type { Env } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const rows = await db
    .prepare(
      `SELECT id, cat, icon, badge, name, description, steps_json, status, updated_at
       FROM cms_lessons
       ORDER BY created_at ASC`,
    )
    .all<{
      id: string;
      cat: string;
      icon: string;
      badge: string;
      name: string;
      description: string;
      steps_json: string;
      status: string;
      updated_at: string;
    }>();

  return json({
    ok: true,
    lessons: (rows.results ?? []).map(item => ({
      id: item.id,
      cat: item.cat,
      icon: item.icon,
      badge: item.badge,
      name: item.name,
      desc: item.description,
      steps: safeSteps(item.steps_json),
      status: item.status,
      updatedAt: item.updated_at,
    })),
  });
};

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<Record<string, unknown>>(context.request, 32 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const id = validateSlugId(body.id);
  if (!id) return errorResponse(400, 'INVALID_ID', 'Mã bài học phải là slug hợp lệ.');

  const cat = typeof body.cat === 'string' ? body.cat.trim() : '';
  if (!LESSON_CATEGORIES.includes(cat as (typeof LESSON_CATEGORIES)[number])) {
    return errorResponse(400, 'INVALID_CATEGORY', 'Nhóm bài học phải là video, ai, social hoặc safety.');
  }

  const name = sanitizeText(body.name, 2, 160, 'Tên bài học');
  if (name.error || !name.value) return errorResponse(400, 'INVALID_NAME', name.error ?? 'Tên bài học không hợp lệ.');

  const desc = sanitizeText(body.desc ?? '', 0, 1000, 'Mô tả bài học');
  const badge = sanitizeText(body.badge ?? '', 0, 60, 'Nhãn bài học');
  const icon = sanitizeText(body.icon ?? '📘', 1, 8, 'Biểu tượng');
  if (desc.error || badge.error || icon.error) {
    return errorResponse(400, 'INVALID_FIELDS', desc.error ?? badge.error ?? icon.error ?? 'Dữ liệu không hợp lệ.');
  }

  const steps = normalizeSteps(body.steps);
  const status = body.status === 'draft' ? 'draft' : 'published';
  const nowIso = new Date().toISOString();

  const existing = await db.prepare('SELECT id FROM cms_lessons WHERE id = ?').bind(id).first();
  if (existing) return errorResponse(409, 'LESSON_EXISTS', 'Mã bài học này đã tồn tại.');

  await db
    .prepare(
      `INSERT INTO cms_lessons (id, cat, icon, badge, name, description, steps_json, status, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      cat,
      icon.value ?? '📘',
      badge.value ?? '',
      name.value,
      desc.value ?? '',
      JSON.stringify(steps),
      status,
      auth.user.id,
      nowIso,
      nowIso,
    )
    .run();

  await logAudit(db, auth.user.id, 'cms.lesson_create', 'lesson', id);
  return json({ ok: true, id }, { status: 201 });
};

export const onRequestPatch: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<Record<string, unknown>>(context.request, 32 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const id = validateSlugId(body.id);
  if (!id) return errorResponse(400, 'INVALID_ID', 'Thiếu mã bài học cần cập nhật.');

  const existing = await db
    .prepare('SELECT * FROM cms_lessons WHERE id = ?')
    .bind(id)
    .first<{
      id: string;
      cat: string;
      icon: string;
      badge: string;
      name: string;
      description: string;
      steps_json: string;
      status: string;
    }>();
  if (!existing) return errorResponse(404, 'LESSON_NOT_FOUND', 'Không tìm thấy bài học.');

  const name = body.name !== undefined ? sanitizeText(body.name, 2, 160, 'Tên bài học') : { value: existing.name };
  if (name.error || !name.value) return errorResponse(400, 'INVALID_NAME', name.error ?? 'Tên bài học không hợp lệ.');

  const desc = body.desc !== undefined ? sanitizeText(body.desc, 0, 1000, 'Mô tả bài học') : { value: existing.description };
  const badge = body.badge !== undefined ? sanitizeText(body.badge, 0, 60, 'Nhãn bài học') : { value: existing.badge };
  if (desc.error || badge.error) return errorResponse(400, 'INVALID_FIELDS', desc.error ?? badge.error ?? 'Dữ liệu không hợp lệ.');

  const nextSteps = body.steps !== undefined ? JSON.stringify(normalizeSteps(body.steps)) : existing.steps_json;
  const nextStatus = body.status === 'draft' || body.status === 'published' ? body.status : existing.status;
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `UPDATE cms_lessons
       SET name = ?, description = ?, badge = ?, steps_json = ?, status = ?, updated_by = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(name.value, desc.value ?? '', badge.value ?? '', nextSteps, nextStatus, auth.user.id, nowIso, id)
    .run();

  await logAudit(db, auth.user.id, 'cms.lesson_update', 'lesson', id);
  return json({ ok: true, id });
};

export const onRequestDelete: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const id = validateSlugId(new URL(context.request.url).searchParams.get('id'));
  if (!id) return errorResponse(400, 'INVALID_ID', 'Thiếu mã bài học cần xóa.');

  await db.prepare('DELETE FROM cms_lessons WHERE id = ?').bind(id).run();
  await logAudit(db, auth.user.id, 'cms.lesson_delete', 'lesson', id);
  return json({ ok: true });
};

function safeSteps(raw: string): Array<{ title: string; detail: string }> {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function normalizeSteps(raw: unknown): Array<{ title: string; detail: string }> {
  if (!Array.isArray(raw)) return [];
  const out: Array<{ title: string; detail: string }> = [];
  for (const step of raw.slice(0, 20)) {
    if (!step || typeof step !== 'object') continue;
    const s = step as { title?: unknown; detail?: unknown };
    if (typeof s.title === 'string' && typeof s.detail === 'string' && s.title.trim()) {
      out.push({ title: s.title.trim().slice(0, 160), detail: s.detail.trim().slice(0, 1000) });
    }
  }
  return out;
}
