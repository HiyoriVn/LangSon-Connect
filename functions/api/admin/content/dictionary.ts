import { logAudit, requireRole } from '../../../_lib/auth';
import { DICT_LANGUAGES, sanitizeText } from '../../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../../_lib/http';
import type { Env } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const language = new URL(context.request.url).searchParams.get('language');
  const validLang = language && DICT_LANGUAGES.includes(language as (typeof DICT_LANGUAGES)[number]);

  const rows = await db
    .prepare(
      `SELECT id, language, term, meaning, example, source, verified, status, updated_at
       FROM cms_dictionary
       ${validLang ? 'WHERE language = ?' : ''}
       ORDER BY language ASC, id ASC`,
    )
    .bind(...(validLang ? [language] : []))
    .all<{
      id: number;
      language: string;
      term: string;
      meaning: string;
      example: string;
      source: string;
      verified: number;
      status: string;
      updated_at: string;
    }>();

  return json({
    ok: true,
    words: (rows.results ?? []).map(w => ({ ...w, verified: w.verified === 1 })),
  });
};

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<Record<string, unknown>>(context.request, 8 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const language = typeof body.language === 'string' ? body.language.trim() : '';
  if (!DICT_LANGUAGES.includes(language as (typeof DICT_LANGUAGES)[number])) {
    return errorResponse(400, 'INVALID_LANGUAGE', 'Ngôn ngữ chỉ nhận Tày, Nùng hoặc Dao.');
  }

  const term = sanitizeText(body.term, 1, 100, 'Từ vựng');
  const meaning = sanitizeText(body.meaning, 1, 200, 'Nghĩa tiếng Việt');
  const example = sanitizeText(body.example ?? '', 0, 300, 'Ví dụ');
  const source = sanitizeText(body.source ?? '', 0, 200, 'Nguồn kiểm chứng');
  if (term.error || !term.value || meaning.error || !meaning.value || example.error || source.error) {
    return errorResponse(400, 'INVALID_FIELDS', term.error ?? meaning.error ?? example.error ?? source.error ?? 'Dữ liệu không hợp lệ.');
  }

  const verified = body.verified === true ? 1 : 0;
  const status = body.status === 'draft' ? 'draft' : 'published';
  const nowIso = new Date().toISOString();

  try {
    const res = await db
      .prepare(
        `INSERT INTO cms_dictionary (language, term, meaning, example, source, verified, status, updated_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(language, term.value, meaning.value, example.value ?? '', source.value ?? '', verified, status, auth.user.id, nowIso, nowIso)
      .run();

    const newId = res.meta?.last_row_id;
    await logAudit(db, auth.user.id, 'cms.dictionary_create', 'dictionary', String(newId ?? ''), {
      language,
      term: term.value,
    });
    return json({ ok: true, id: newId }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message.includes('UNIQUE')) {
      return errorResponse(409, 'WORD_EXISTS', 'Từ vựng này đã tồn tại trong ngôn ngữ đã chọn.');
    }
    throw err;
  }
};

export const onRequestPatch: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<Record<string, unknown>>(context.request, 8 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) return errorResponse(400, 'INVALID_ID', 'Thiếu mã từ vựng.');

  const existing = await db
    .prepare('SELECT * FROM cms_dictionary WHERE id = ?')
    .bind(id)
    .first<{
      id: number;
      language: string;
      term: string;
      meaning: string;
      example: string;
      source: string;
      verified: number;
      status: string;
    }>();
  if (!existing) return errorResponse(404, 'WORD_NOT_FOUND', 'Không tìm thấy từ vựng.');

  const term = body.term !== undefined ? sanitizeText(body.term, 1, 100, 'Từ vựng') : { value: existing.term };
  const meaning = body.meaning !== undefined ? sanitizeText(body.meaning, 1, 200, 'Nghĩa tiếng Việt') : { value: existing.meaning };
  const example = body.example !== undefined ? sanitizeText(body.example, 0, 300, 'Ví dụ') : { value: existing.example };
  const source = body.source !== undefined ? sanitizeText(body.source, 0, 200, 'Nguồn kiểm chứng') : { value: existing.source };
  if (term.error || !term.value || meaning.error || !meaning.value || example.error || source.error) {
    return errorResponse(400, 'INVALID_FIELDS', term.error ?? meaning.error ?? example.error ?? source.error ?? 'Dữ liệu không hợp lệ.');
  }

  const verified = typeof body.verified === 'boolean' ? (body.verified ? 1 : 0) : existing.verified;
  const status = body.status === 'draft' || body.status === 'published' ? body.status : existing.status;
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `UPDATE cms_dictionary
       SET term = ?, meaning = ?, example = ?, source = ?, verified = ?, status = ?, updated_by = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(term.value, meaning.value, example.value ?? '', source.value ?? '', verified, status, auth.user.id, nowIso, id)
    .run();

  await logAudit(db, auth.user.id, 'cms.dictionary_update', 'dictionary', String(id));
  return json({ ok: true, id });
};

export const onRequestDelete: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const id = Number(new URL(context.request.url).searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) return errorResponse(400, 'INVALID_ID', 'Thiếu mã từ vựng cần xóa.');

  await db.prepare('DELETE FROM cms_dictionary WHERE id = ?').bind(id).run();
  await logAudit(db, auth.user.id, 'cms.dictionary_delete', 'dictionary', String(id));
  return json({ ok: true });
};
