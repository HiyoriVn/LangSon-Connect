import { logAudit, requireRole } from '../../../_lib/auth';
import { EXPLORE_CATEGORIES, sanitizeText, validateSlugId } from '../../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../../_lib/http';
import type { Env } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const url = new URL(context.request.url);
  const category = url.searchParams.get('category');
  const statusFilter = url.searchParams.get('status');
  const verificationFilter = url.searchParams.get('verification');

  const where: string[] = [];
  const binds: unknown[] = [];
  if (category && EXPLORE_CATEGORIES.includes(category as (typeof EXPLORE_CATEGORIES)[number])) {
    where.push('category = ?');
    binds.push(category);
  }
  if (statusFilter === 'published' || statusFilter === 'draft') {
    where.push('status = ?');
    binds.push(statusFilter);
  }
  if (verificationFilter === 'pending_verification' || verificationFilter === 'verified') {
    where.push('verification_status = ?');
    binds.push(verificationFilter);
  }

  const rows = await db
    .prepare(
      `SELECT id, category, title, subtitle, summary, meaning, highlights_json, image, gallery_json, source, area, status, verification_status, verified_source, verified_by, verified_at, updated_at
       FROM cms_explore_items
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY category ASC, title ASC`,
    )
    .bind(...binds)
    .all<{
      id: string;
      category: string;
      title: string;
      subtitle: string;
      summary: string;
      meaning: string;
      highlights_json: string;
      image: string | null;
      gallery_json: string;
      source: string;
      area: string;
      status: string;
      verification_status: string;
      verified_source: string;
      verified_by: string | null;
      verified_at: string | null;
      updated_at: string;
    }>();

  return json({
    ok: true,
    items: (rows.results ?? []).map(item => ({
      ...item,
      highlights: safeStringArray(item.highlights_json),
      gallery: safeStringArray(item.gallery_json),
      verificationStatus: item.verification_status === 'verified' ? 'verified' : 'pending_verification',
      verifiedSource: item.verified_source ?? '',
      verifiedBy: item.verified_by ?? null,
      verifiedAt: item.verified_at ?? null,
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
  if (!id) return errorResponse(400, 'INVALID_ID', 'Mã mục phải là slug chữ thường/số/gạch ngang (3–64 ký tự).');

  const category = typeof body.category === 'string' ? body.category.trim() : '';
  if (!EXPLORE_CATEGORIES.includes(category as (typeof EXPLORE_CATEGORIES)[number])) {
    return errorResponse(400, 'INVALID_CATEGORY', 'Chuyên mục khám phá không hợp lệ.');
  }

  const title = sanitizeText(body.title, 2, 160, 'Tiêu đề');
  if (title.error || !title.value) return errorResponse(400, 'INVALID_TITLE', title.error ?? 'Tiêu đề không hợp lệ.');

  const subtitle = sanitizeText(body.subtitle ?? '', 0, 200, 'Phụ đề');
  const summary = sanitizeText(body.summary ?? '', 0, 1500, 'Tóm tắt');
  const meaning = sanitizeText(body.meaning ?? '', 0, 2000, 'Ý nghĩa');
  const area = sanitizeText(body.area ?? '', 0, 80, 'Khu vực');
  if (subtitle.error || summary.error || meaning.error || area.error) {
    return errorResponse(400, 'INVALID_FIELDS', subtitle.error ?? summary.error ?? meaning.error ?? area.error ?? 'Dữ liệu không hợp lệ.');
  }

  const image = validateAssetImage(body.image);
  if (image.error) return errorResponse(400, 'INVALID_IMAGE', image.error);

  const galleryCheck = normalizeGallery(body.gallery);
  if (galleryCheck.error) return errorResponse(400, 'INVALID_GALLERY', galleryCheck.error);
  const sourceCheck = sanitizeText(body.source ?? '', 0, 240, 'Nguồn thông tin');
  if (sourceCheck.error) return errorResponse(400, 'INVALID_SOURCE', sourceCheck.error);

  const highlights = normalizeHighlights(body.highlights);
  const status = body.status === 'draft' ? 'draft' : 'published';
  const nowIso = new Date().toISOString();

  const existing = await db.prepare('SELECT id FROM cms_explore_items WHERE id = ?').bind(id).first();
  if (existing) return errorResponse(409, 'ITEM_EXISTS', 'Mã mục này đã tồn tại.');

  await db
    .prepare(
      `INSERT INTO cms_explore_items
       (id, category, title, subtitle, summary, meaning, highlights_json, image, gallery_json, source, area, status, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      category,
      title.value,
      subtitle.value ?? '',
      summary.value ?? '',
      meaning.value ?? '',
      JSON.stringify(highlights),
      image.value ?? null,
      JSON.stringify(galleryCheck.value),
      sourceCheck.value ?? '',
      area.value ?? '',
      status,
      auth.user.id,
      nowIso,
      nowIso,
    )
    .run();

  await logAudit(db, auth.user.id, 'cms.explore_create', 'explore', id, { category });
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
  if (!id) return errorResponse(400, 'INVALID_ID', 'Thiếu mã mục cần cập nhật.');

  const existing = await db
    .prepare('SELECT * FROM cms_explore_items WHERE id = ?')
    .bind(id)
    .first<{
      id: string;
      category: string;
      title: string;
      subtitle: string;
      summary: string;
      meaning: string;
      highlights_json: string;
      image: string | null;
      gallery_json: string;
      source: string;
      area: string;
      status: string;
      verification_status: string;
      verified_source: string;
      verified_by: string | null;
      verified_at: string | null;
    }>();
  if (!existing) return errorResponse(404, 'ITEM_NOT_FOUND', 'Không tìm thấy mục cần sửa.');

  const title = body.title !== undefined ? sanitizeText(body.title, 2, 160, 'Tiêu đề') : { value: existing.title };
  if (title.error || !title.value) return errorResponse(400, 'INVALID_TITLE', title.error ?? 'Tiêu đề không hợp lệ.');

  const subtitle = body.subtitle !== undefined ? sanitizeText(body.subtitle, 0, 200, 'Phụ đề') : { value: existing.subtitle };
  const summary = body.summary !== undefined ? sanitizeText(body.summary, 0, 1500, 'Tóm tắt') : { value: existing.summary };
  const meaning = body.meaning !== undefined ? sanitizeText(body.meaning, 0, 2000, 'Ý nghĩa') : { value: existing.meaning };
  const area = body.area !== undefined ? sanitizeText(body.area, 0, 80, 'Khu vực') : { value: existing.area };
  if (subtitle.error || summary.error || meaning.error || area.error) {
    return errorResponse(400, 'INVALID_FIELDS', subtitle.error ?? summary.error ?? meaning.error ?? area.error ?? 'Dữ liệu không hợp lệ.');
  }

  let nextImage = existing.image;
  if (body.image !== undefined) {
    const imgCheck = validateAssetImage(body.image);
    if (imgCheck.error) return errorResponse(400, 'INVALID_IMAGE', imgCheck.error);
    nextImage = imgCheck.value ?? null;
  }

  let nextGallery = existing.gallery_json ?? '[]';
  if (body.gallery !== undefined) {
    const galCheck = normalizeGallery(body.gallery);
    if (galCheck.error) return errorResponse(400, 'INVALID_GALLERY', galCheck.error);
    nextGallery = JSON.stringify(galCheck.value);
  }
  const sourceVal = body.source !== undefined ? sanitizeText(body.source, 0, 240, 'Nguồn thông tin') : { value: existing.source ?? '' };
  if (sourceVal.error) return errorResponse(400, 'INVALID_SOURCE', sourceVal.error);

  const nextHighlights = body.highlights !== undefined ? JSON.stringify(normalizeHighlights(body.highlights)) : existing.highlights_json;
  const nextStatus = body.status === 'draft' || body.status === 'published' ? body.status : existing.status;

  let nextVerificationStatus = existing.verification_status === 'verified' ? 'verified' : 'pending_verification';
  let nextVerifiedSource = existing.verified_source ?? '';
  let nextVerifiedBy = existing.verified_by ?? null;
  let nextVerifiedAt = existing.verified_at ?? null;
  const nowIso = new Date().toISOString();

  if (body.verifiedSource !== undefined) {
    const vsCheck = sanitizeText(body.verifiedSource, 0, 300, 'Nguồn xác minh');
    if (vsCheck.error) return errorResponse(400, 'INVALID_VERIFIED_SOURCE', vsCheck.error);
    nextVerifiedSource = vsCheck.value ?? '';
  }
  if (body.verificationStatus === 'verified') {
    const effectiveSource = nextVerifiedSource.trim() || (sourceVal.value ?? '').trim();
    if (effectiveSource.length < 3) {
      return errorResponse(
        400,
        'VERIFIED_SOURCE_REQUIRED',
        'Vui lòng nhập nguồn tham khảo xác minh (ít nhất 3 ký tự) trước khi đánh dấu Đã xác minh.',
      );
    }
    nextVerificationStatus = 'verified';
    nextVerifiedSource = effectiveSource;
    nextVerifiedBy = auth.user.id;
    nextVerifiedAt = nowIso;
  } else if (body.verificationStatus === 'pending_verification') {
    nextVerificationStatus = 'pending_verification';
    nextVerifiedBy = null;
    nextVerifiedAt = null;
  }

  await db
    .prepare(
      `UPDATE cms_explore_items
       SET title = ?, subtitle = ?, summary = ?, meaning = ?, highlights_json = ?, image = ?, gallery_json = ?, source = ?, area = ?, status = ?, verification_status = ?, verified_source = ?, verified_by = ?, verified_at = ?, updated_by = ?, updated_at = ?
       WHERE id = ?`,
    )
    .bind(
      title.value,
      subtitle.value ?? '',
      summary.value ?? '',
      meaning.value ?? '',
      nextHighlights,
      nextImage,
      nextGallery,
      sourceVal.value ?? '',
      area.value ?? '',
      nextStatus,
      nextVerificationStatus,
      nextVerifiedSource,
      nextVerifiedBy,
      nextVerifiedAt,
      auth.user.id,
      nowIso,
      id,
    )
    .run();

  await logAudit(db, auth.user.id, 'cms.explore_update', 'explore', id, {
    status: nextStatus,
    verificationStatus: nextVerificationStatus,
  });
  return json({ ok: true, id, status: nextStatus, verificationStatus: nextVerificationStatus });
};

export const onRequestDelete: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'editor']);
  if (auth instanceof Response) return auth;

  const id = validateSlugId(new URL(context.request.url).searchParams.get('id'));
  if (!id) return errorResponse(400, 'INVALID_ID', 'Thiếu mã mục cần xóa.');

  await db.prepare('DELETE FROM cms_explore_items WHERE id = ?').bind(id).run();
  await logAudit(db, auth.user.id, 'cms.explore_delete', 'explore', id);
  return json({ ok: true });
};

function safeStringArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function normalizeHighlights(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is string => typeof x === 'string')
    .map(s => s.trim())
    .filter(Boolean)
    .slice(0, 12);
}

function validateAssetImage(raw: unknown): { value?: string | null; error?: string } {
  if (raw === undefined || raw === null || raw === '') return { value: null };
  if (typeof raw !== 'string') return { error: 'Đường dẫn ảnh không hợp lệ.' };
  const trimmed = raw.trim();
  if (/^\/assets\/(?:explore\/[a-z0-9-]+\/)?[a-z0-9._-]+\.(?:jpg|jpeg|png|webp)$/i.test(trimmed)) return { value: trimmed };
  return { error: 'Đường dẫn ảnh phải nằm trong /assets/ (jpg, png, webp).' };
}

function normalizeGallery(raw: unknown): { value: string[]; error?: string } {
  if (raw === undefined || raw === null) return { value: [] };
  if (!Array.isArray(raw)) return { value: [], error: 'Album ảnh phải là danh sách đường dẫn.' };
  const out: string[] = [];
  for (const entry of raw.slice(0, 12)) {
    const check = validateAssetImage(entry);
    if (check.error) return { value: [], error: check.error };
    if (check.value && !out.includes(check.value)) out.push(check.value);
  }
  return { value: out };
}
