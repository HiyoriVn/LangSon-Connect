import { logAudit, requireRole } from '../../../_lib/auth';
import { sanitizeText, validateSlugId } from '../../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../../_lib/http';
import type { Env } from '../../../_lib/types';

const VALID_DOMAINS = ['livestock', 'crops', 'forestry', 'aquaculture'] as const;

interface LivelihoodRow {
  id: string;
  domain: string;
  is_overview: number;
  sort_order: number;
  title: string;
  subtitle: string;
  summary: string;
  image: string | null;
  video_url: string | null;
  video_poster: string | null;
  sections_json: string;
  safety_note: string;
  source_title: string;
  source_url: string;
  status: string;
  verification_status: string;
  verification_note: string;
  updated_at: string;
}

function normalizeSections(raw: unknown): Array<{ title: string; points: string[] }> {
  if (!Array.isArray(raw)) return [];
  const out: Array<{ title: string; points: string[] }> = [];
  for (const sec of raw) {
    if (!sec || typeof sec !== 'object') continue;
    const rec = sec as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim().slice(0, 160) : '';
    const points = Array.isArray(rec.points)
      ? rec.points
          .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
          .map(p => p.trim().slice(0, 600))
      : [];
    if (title && points.length > 0) out.push({ title, points });
  }
  return out.slice(0, 12);
}

function safeAssetUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('https://')) {
    return trimmed.slice(0, 400);
  }
  return null;
}

function mapRow(item: LivelihoodRow) {
  let sections: Array<{ title: string; points: string[] }> = [];
  try {
    const parsed = JSON.parse(item.sections_json);
    if (Array.isArray(parsed)) sections = parsed;
  } catch {
    sections = [];
  }
  return {
    id: item.id,
    domain: item.domain,
    isOverview: item.is_overview === 1,
    sortOrder: item.sort_order,
    title: item.title,
    subtitle: item.subtitle,
    summary: item.summary,
    image: item.image,
    videoUrl: item.video_url,
    videoPoster: item.video_poster,
    sections,
    safetyNote: item.safety_note,
    sourceTitle: item.source_title,
    sourceUrl: item.source_url,
    status: item.status === 'draft' ? 'draft' : 'published',
    verificationStatus: item.verification_status === 'verified' ? 'verified' : 'pending_verification',
    verificationNote: item.verification_note,
    updatedAt: item.updated_at,
  };
}

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const rows = await db
    .prepare(
      `SELECT id, domain, is_overview, sort_order, title, subtitle, summary, image, video_url, video_poster,
              sections_json, safety_note, source_title, source_url, status, verification_status, verification_note, updated_at
       FROM cms_livelihood
       ORDER BY domain ASC, sort_order ASC, created_at ASC`,
    )
    .all<LivelihoodRow>();

  return json({
    ok: true,
    items: (rows.results ?? []).map(mapRow),
  });
};

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<Record<string, unknown>>(context.request, 48 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const id = validateSlugId(body.id);
  if (!id) return errorResponse(400, 'INVALID_ID', 'Mã bài học sinh kế phải là slug hợp lệ.');

  const domain = typeof body.domain === 'string' ? body.domain.trim() : '';
  if (!VALID_DOMAINS.includes(domain as (typeof VALID_DOMAINS)[number])) {
    return errorResponse(400, 'INVALID_DOMAIN', 'Lĩnh vực phải là livestock, crops, forestry hoặc aquaculture.');
  }

  const title = sanitizeText(body.title, 3, 200, 'Tiêu đề');
  if (title.error || !title.value) return errorResponse(400, 'INVALID_TITLE', title.error ?? 'Tiêu đề không hợp lệ.');

  const subtitle = sanitizeText(body.subtitle ?? '', 0, 240, 'Phụ đề');
  const summary = sanitizeText(body.summary ?? '', 0, 1200, 'Tóm tắt');
  const safetyNote = sanitizeText(body.safetyNote ?? '', 0, 1000, 'Lưu ý an toàn');
  const sourceTitle = sanitizeText(body.sourceTitle ?? '', 0, 240, 'Tên nguồn');
  const sourceUrl = sanitizeText(body.sourceUrl ?? '', 0, 500, 'Đường dẫn nguồn');
  const verificationNote = sanitizeText(body.verificationNote ?? '', 0, 1000, 'Ghi chú kiểm chứng');
  if (
    subtitle.error ||
    summary.error ||
    safetyNote.error ||
    sourceTitle.error ||
    sourceUrl.error ||
    verificationNote.error
  ) {
    return errorResponse(400, 'INVALID_FIELDS', 'Dữ liệu bài học sinh kế không hợp lệ.');
  }

  const existing = await db.prepare('SELECT id FROM cms_livelihood WHERE id = ?').bind(id).first();
  if (existing) return errorResponse(409, 'ITEM_EXISTS', 'Mã bài học sinh kế đã tồn tại.');

  const status = body.status === 'draft' ? 'draft' : 'published';
  const verificationStatus = body.verificationStatus === 'verified' ? 'verified' : 'pending_verification';
  const isOverview = body.isOverview ? 1 : 0;
  const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Math.max(0, Math.min(999, Number(body.sortOrder))) : 10;
  const sections = normalizeSections(body.sections);
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO cms_livelihood
       (id, domain, is_overview, sort_order, title, subtitle, summary, image, video_url, video_poster,
        sections_json, safety_note, source_title, source_url, status, verification_status, verification_note,
        updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      domain,
      isOverview,
      sortOrder,
      title.value,
      subtitle.value ?? '',
      summary.value ?? '',
      safeAssetUrl(body.image),
      safeAssetUrl(body.videoUrl),
      safeAssetUrl(body.videoPoster),
      JSON.stringify(sections),
      safetyNote.value ?? '',
      sourceTitle.value ?? '',
      sourceUrl.value ?? '',
      status,
      verificationStatus,
      verificationNote.value ?? '',
      auth.user.id,
      nowIso,
      nowIso,
    )
    .run();

  await logAudit(db, auth.user.id, 'cms.livelihood.create', 'livelihood', id, { domain, status, verificationStatus });
  return json({ ok: true, id }, { status: 201 });
};

export const onRequestPatch: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const parsed = await parseJsonBody<Record<string, unknown>>(context.request, 48 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const id = validateSlugId(body.id);
  if (!id) return errorResponse(400, 'INVALID_ID', 'Mã bài học sinh kế không hợp lệ.');

  const existing = await db.prepare('SELECT * FROM cms_livelihood WHERE id = ?').bind(id).first<LivelihoodRow>();
  if (!existing) return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy bài học sinh kế.');

  const domain =
    typeof body.domain === 'string' && VALID_DOMAINS.includes(body.domain as (typeof VALID_DOMAINS)[number])
      ? body.domain
      : existing.domain;

  const titleCheck =
    body.title !== undefined ? sanitizeText(body.title, 3, 200, 'Tiêu đề') : { value: existing.title };
  if ('error' in titleCheck && titleCheck.error) {
    return errorResponse(400, 'INVALID_TITLE', titleCheck.error);
  }

  const nextSubtitle =
    typeof body.subtitle === 'string' ? body.subtitle.trim().slice(0, 240) : existing.subtitle;
  const nextSummary =
    typeof body.summary === 'string' ? body.summary.trim().slice(0, 1200) : existing.summary;
  const nextImage = body.image !== undefined ? safeAssetUrl(body.image) : existing.image;
  const nextVideoUrl = body.videoUrl !== undefined ? safeAssetUrl(body.videoUrl) : existing.video_url;
  const nextVideoPoster = body.videoPoster !== undefined ? safeAssetUrl(body.videoPoster) : existing.video_poster;
  const nextSectionsJson =
    body.sections !== undefined ? JSON.stringify(normalizeSections(body.sections)) : existing.sections_json;
  const nextSafetyNote =
    typeof body.safetyNote === 'string' ? body.safetyNote.trim().slice(0, 1000) : existing.safety_note;
  const nextSourceTitle =
    typeof body.sourceTitle === 'string' ? body.sourceTitle.trim().slice(0, 240) : existing.source_title;
  const nextSourceUrl =
    typeof body.sourceUrl === 'string' ? body.sourceUrl.trim().slice(0, 500) : existing.source_url;
  const nextStatus =
    body.status === 'draft' ? 'draft' : body.status === 'published' ? 'published' : existing.status;
  const nextVerification =
    body.verificationStatus === 'verified'
      ? 'verified'
      : body.verificationStatus === 'pending_verification'
        ? 'pending_verification'
        : existing.verification_status;
  const nextVerificationNote =
    typeof body.verificationNote === 'string'
      ? body.verificationNote.trim().slice(0, 1000)
      : existing.verification_note;
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `UPDATE cms_livelihood
       SET domain = ?, title = ?, subtitle = ?, summary = ?, image = ?, video_url = ?, video_poster = ?,
           sections_json = ?, safety_note = ?, source_title = ?, source_url = ?,
           status = ?, verification_status = ?, verification_note = ?, updated_by = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      domain,
      titleCheck.value ?? existing.title,
      nextSubtitle,
      nextSummary,
      nextImage,
      nextVideoUrl,
      nextVideoPoster,
      nextSectionsJson,
      nextSafetyNote,
      nextSourceTitle,
      nextSourceUrl,
      nextStatus,
      nextVerification,
      nextVerificationNote,
      auth.user.id,
      nowIso,
      id,
    )
    .run();

  await logAudit(db, auth.user.id, 'cms.livelihood.update', 'livelihood', id, {
    status: nextStatus,
    verificationStatus: nextVerification,
  });
  return json({ ok: true, id });
};

export const onRequestDelete: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const id = validateSlugId(new URL(context.request.url).searchParams.get('id'));
  if (!id) return errorResponse(400, 'INVALID_ID', 'Thiếu mã bài học sinh kế cần xóa.');

  const res = await db.prepare('DELETE FROM cms_livelihood WHERE id = ?').bind(id).run();
  if (!res.meta.changes) return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy bài học sinh kế.');

  await logAudit(db, auth.user.id, 'cms.livelihood.delete', 'livelihood', id);
  return json({ ok: true });
};
