import { logAudit, requireRole } from '../../../_lib/auth';
import { sanitizeText, validateSlugId } from '../../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../../_lib/http';
import type { Env } from '../../../_lib/types';

interface PhraseRow {
  id: string;
  topic_id: string;
  topic_title: string;
  sort_order: number;
  q_vi: string;
  q_en: string;
  q_zh: string;
  q_pinyin: string;
  a_vi: string;
  a_en: string;
  a_zh: string;
  a_pinyin: string;
  status: string;
  verification_status: string;
  updated_at: string;
}

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const rows = await db
    .prepare(
      `SELECT id, topic_id, topic_title, sort_order, q_vi, q_en, q_zh, q_pinyin, a_vi, a_en, a_zh, a_pinyin,
              status, verification_status, updated_at
       FROM cms_phrases
       ORDER BY sort_order ASC, created_at ASC`,
    )
    .all<PhraseRow>();

  return json({
    ok: true,
    phrases: (rows.results ?? []).map(p => ({
      id: p.id,
      topicId: p.topic_id,
      topicTitle: p.topic_title,
      sortOrder: p.sort_order,
      q_vi: p.q_vi,
      q_en: p.q_en,
      q_zh: p.q_zh,
      q_pinyin: p.q_pinyin,
      a_vi: p.a_vi,
      a_en: p.a_en,
      a_zh: p.a_zh,
      a_pinyin: p.a_pinyin,
      status: p.status === 'draft' ? 'draft' : 'published',
      verificationStatus: p.verification_status === 'verified' ? 'verified' : 'pending_verification',
      updatedAt: p.updated_at,
    })),
  });
};

export const onRequestPatch: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<Record<string, unknown>>(context.request, 16 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const id = validateSlugId(body.id);
  if (!id) return errorResponse(400, 'INVALID_ID', 'Mã hội thoại không hợp lệ.');

  const existing = await db.prepare('SELECT * FROM cms_phrases WHERE id = ?').bind(id).first<PhraseRow>();
  if (!existing) return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy cặp hội thoại.');

  const fields = {
    q_vi: typeof body.q_vi === 'string' ? body.q_vi.trim().slice(0, 400) : existing.q_vi,
    q_en: typeof body.q_en === 'string' ? body.q_en.trim().slice(0, 400) : existing.q_en,
    q_zh: typeof body.q_zh === 'string' ? body.q_zh.trim().slice(0, 400) : existing.q_zh,
    q_pinyin: typeof body.q_pinyin === 'string' ? body.q_pinyin.trim().slice(0, 400) : existing.q_pinyin,
    a_vi: typeof body.a_vi === 'string' ? body.a_vi.trim().slice(0, 400) : existing.a_vi,
    a_en: typeof body.a_en === 'string' ? body.a_en.trim().slice(0, 400) : existing.a_en,
    a_zh: typeof body.a_zh === 'string' ? body.a_zh.trim().slice(0, 400) : existing.a_zh,
    a_pinyin: typeof body.a_pinyin === 'string' ? body.a_pinyin.trim().slice(0, 400) : existing.a_pinyin,
    status: body.status === 'draft' ? 'draft' : body.status === 'published' ? 'published' : existing.status,
    verificationStatus:
      body.verificationStatus === 'verified'
        ? 'verified'
        : body.verificationStatus === 'pending_verification'
          ? 'pending_verification'
          : existing.verification_status,
  };

  const checkVi = sanitizeText(fields.q_vi, 2, 400, 'Câu hỏi tiếng Việt');
  if (checkVi.error) return errorResponse(400, 'INVALID_FIELDS', checkVi.error);

  const nowIso = new Date().toISOString();
  await db
    .prepare(
      `UPDATE cms_phrases
       SET q_vi = ?, q_en = ?, q_zh = ?, q_pinyin = ?, a_vi = ?, a_en = ?, a_zh = ?, a_pinyin = ?,
           status = ?, verification_status = ?, updated_by = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      fields.q_vi,
      fields.q_en,
      fields.q_zh,
      fields.q_pinyin,
      fields.a_vi,
      fields.a_en,
      fields.a_zh,
      fields.a_pinyin,
      fields.status,
      fields.verificationStatus,
      auth.user.id,
      nowIso,
      id,
    )
    .run();

  await logAudit(db, auth.user.id, 'cms.phrases.update', 'phrase', id, {
    status: fields.status,
    verificationStatus: fields.verificationStatus,
  });
  return json({ ok: true, id });
};
