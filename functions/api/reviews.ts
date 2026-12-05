import { getSessionAuth, logAudit, requireAuth } from '../_lib/auth';
import {
  initialModerationStatus,
  parsePagination,
  REVIEW_ITEM_TYPES,
  sanitizeText,
  validateSlugId,
} from '../_lib/community';
import type { ReviewItemType } from '../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../_lib/http';
import { attachMediaToTarget, getMediaByTargets } from '../_lib/media';
import { consumeRateLimit } from '../_lib/rateLimit';
import type { Env, UserRole } from '../_lib/types';

interface ReviewRow {
  id: string;
  item_type: ReviewItemType;
  item_id: string;
  user_id: string;
  rating: number;
  comment: string;
  moderation_status: string;
  moderation_note: string | null;
  created_at: string;
  updated_at: string;
  author_username: string;
  author_display_name: string;
  author_avatar_url: string | null;
  author_role: UserRole;
}

function mapReview(row: ReviewRow) {
  return {
    id: row.id,
    itemType: row.item_type,
    itemId: row.item_id,
    rating: Number(row.rating),
    comment: row.comment,
    moderationStatus: row.moderation_status,
    moderationNote: row.moderation_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    author: {
      id: row.user_id,
      username: row.author_username,
      displayName: row.author_display_name,
      avatarUrl: row.author_avatar_url,
      role: row.author_role,
    },
  };
}

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const url = new URL(context.request.url);
  if (url.searchParams.get('summary') === '1') {
    const itemType = url.searchParams.get('itemType');
    const binds: unknown[] = [];
    let typeFilter = '';
    if (itemType && REVIEW_ITEM_TYPES.includes(itemType as ReviewItemType)) {
      typeFilter = ' AND item_type = ?';
      binds.push(itemType);
    }

    const rows = await db
      .prepare(
        `SELECT item_type, item_id, COUNT(*) AS review_count, ROUND(AVG(rating), 2) AS avg_rating
         FROM item_reviews
         WHERE moderation_status = 'approved'${typeFilter}
         GROUP BY item_type, item_id`,
      )
      .bind(...binds)
      .all<{ item_type: string; item_id: string; review_count: number; avg_rating: number }>();

    const summaries: Record<string, { itemType: string; itemId: string; reviewCount: number; averageRating: number }> = {};
    for (const row of rows.results ?? []) {
      summaries[`${row.item_type}:${row.item_id}`] = {
        itemType: row.item_type,
        itemId: row.item_id,
        reviewCount: Number(row.review_count ?? 0),
        averageRating: Number(row.avg_rating ?? 0),
      };
    }

    return json({ ok: true, summaries });
  }

  const itemType = url.searchParams.get('itemType') ?? '';
  const itemId = validateSlugId(url.searchParams.get('itemId'));
  if (!REVIEW_ITEM_TYPES.includes(itemType as ReviewItemType) || !itemId) {
    return errorResponse(400, 'INVALID_ITEM', 'Thiếu hoặc sai loại/mã địa điểm hoặc món ăn.');
  }

  const auth = await getSessionAuth(db, context.request);
  const { page, limit, offset } = parsePagination(url, 10, 30);

  const stats = await db
    .prepare(
      `SELECT COUNT(*) AS review_count, ROUND(AVG(rating), 2) AS avg_rating
       FROM item_reviews
       WHERE item_type = ? AND item_id = ? AND moderation_status = 'approved'`,
    )
    .bind(itemType, itemId)
    .first<{ review_count: number; avg_rating: number | null }>();

  const rows = await db
    .prepare(
      `SELECT
         r.id, r.item_type, r.item_id, r.user_id, r.rating, r.comment,
         r.moderation_status, r.moderation_note, r.created_at, r.updated_at,
         u.username AS author_username,
         u.display_name AS author_display_name,
         u.avatar_url AS author_avatar_url,
         u.role AS author_role
       FROM item_reviews r
       INNER JOIN users u ON u.id = r.user_id
       WHERE r.item_type = ? AND r.item_id = ? AND r.moderation_status = 'approved'
       ORDER BY r.updated_at DESC
       LIMIT ? OFFSET ?`,
    )
    .bind(itemType, itemId, limit, offset)
    .all<ReviewRow>();

  let myReview = null;
  if (auth) {
    const mine = await db
      .prepare(
        `SELECT
           r.id, r.item_type, r.item_id, r.user_id, r.rating, r.comment,
           r.moderation_status, r.moderation_note, r.created_at, r.updated_at,
           u.username AS author_username,
           u.display_name AS author_display_name,
           u.avatar_url AS author_avatar_url,
           u.role AS author_role
         FROM item_reviews r
         INNER JOIN users u ON u.id = r.user_id
         WHERE r.item_type = ? AND r.item_id = ? AND r.user_id = ?
         LIMIT 1`,
      )
      .bind(itemType, itemId, auth.user.id)
      .first<ReviewRow>();
    if (mine) myReview = mapReview(mine);
  }

  const total = Number(stats?.review_count ?? 0);
  const reviewRows = rows.results ?? [];
  const allIds = [...new Set([...reviewRows.map(r => r.id), ...(myReview ? [myReview.id] : [])])];
  const isMod = auth ? auth.user.role === 'admin' || auth.user.role === 'moderator' : false;
  const mediaMap = await getMediaByTargets(db, 'review', allIds, auth?.user.id ?? '', isMod);

  return json({
    ok: true,
    itemType,
    itemId,
    summary: {
      reviewCount: total,
      averageRating: total > 0 ? Number(stats?.avg_rating ?? 0) : 0,
    },
    myReview: myReview ? { ...myReview, media: mediaMap.get(myReview.id) ?? [] } : null,
    reviews: reviewRows.map(r => ({ ...mapReview(r), media: mediaMap.get(r.id) ?? [] })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
};

async function upsertReview(context: EventContext<Env, string, Record<string, unknown>>): Promise<Response> {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const rate = await consumeRateLimit(db, `review:upsert:${auth.user.id}`, 20, 15 * 60, 10 * 60);
  if (!rate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Bạn gửi đánh giá quá nhanh. Vui lòng thử lại sau vài phút.',
      { retryAfter: rate.retryAfter },
      { 'Retry-After': String(rate.retryAfter) },
    );
  }

  const parsed = await parseJsonBody<{
    itemType?: unknown;
    itemId?: unknown;
    rating?: unknown;
    comment?: unknown;
    mediaIds?: unknown;
  }>(context.request, 12 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const itemType = typeof body.itemType === 'string' ? body.itemType.trim() : '';
  if (!REVIEW_ITEM_TYPES.includes(itemType as ReviewItemType)) {
    return errorResponse(400, 'INVALID_ITEM_TYPE', 'Chỉ hỗ trợ đánh giá địa điểm (places) hoặc món ăn (food).');
  }

  const itemId = validateSlugId(body.itemId);
  if (!itemId) {
    return errorResponse(400, 'INVALID_ITEM_ID', 'Mã địa điểm hoặc món ăn không hợp lệ.');
  }

  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return errorResponse(400, 'INVALID_RATING', 'Số sao đánh giá phải là số nguyên từ 1 đến 5.');
  }

  const commentCheck = sanitizeText(body.comment ?? '', 0, 1000, 'Bình luận đánh giá');
  if (commentCheck.error || commentCheck.value === undefined) {
    return errorResponse(400, 'INVALID_COMMENT', commentCheck.error ?? 'Bình luận đánh giá không hợp lệ.');
  }

  // Verify the item exists in CMS table (when seeded)
  const itemExists = await db
    .prepare('SELECT id FROM cms_explore_items WHERE id = ? AND category = ? LIMIT 1')
    .bind(itemId, itemType)
    .first();
  if (!itemExists) {
    return errorResponse(404, 'ITEM_NOT_FOUND', 'Không tìm thấy địa điểm hoặc món ăn để đánh giá.');
  }

  const existing = await db
    .prepare('SELECT id FROM item_reviews WHERE item_type = ? AND item_id = ? AND user_id = ? LIMIT 1')
    .bind(itemType, itemId, auth.user.id)
    .first<{ id: string }>();

  const status = initialModerationStatus(auth.user.role);
  const nowIso = new Date().toISOString();
  const reviewId = existing?.id ?? crypto.randomUUID();
  const updatedExisting = Boolean(existing);

  if (existing) {
    await db
      .prepare(
        `UPDATE item_reviews
         SET rating = ?, comment = ?, moderation_status = ?, moderation_note = NULL, updated_at = ?
         WHERE id = ?`,
      )
      .bind(rating, commentCheck.value, status, nowIso, reviewId)
      .run();
  } else {
    await db
      .prepare(
        `INSERT INTO item_reviews
         (id, item_type, item_id, user_id, rating, comment, moderation_status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(reviewId, itemType, itemId, auth.user.id, rating, commentCheck.value, status, nowIso, nowIso)
      .run();
  }

  if (Array.isArray(body.mediaIds) && body.mediaIds.length > 0) {
    const ids = body.mediaIds.filter((x): x is string => typeof x === 'string');
    const attached = await attachMediaToTarget(db, auth.user.id, ids, 'review', reviewId, status);
    if (!attached.ok) {
      return errorResponse(400, 'INVALID_MEDIA_ATTACHMENT', attached.error ?? 'Không thể đính kèm media.');
    }
  }

  const stats = await db
    .prepare(
      `SELECT COUNT(*) AS review_count, ROUND(AVG(rating), 2) AS avg_rating
       FROM item_reviews
       WHERE item_type = ? AND item_id = ? AND moderation_status = 'approved'`,
    )
    .bind(itemType, itemId)
    .first<{ review_count: number; avg_rating: number | null }>();

  await logAudit(
    db,
    auth.user.id,
    updatedExisting ? 'review.update' : 'review.create',
    'review',
    reviewId,
    { itemType, itemId, rating, status },
  );

  const total = Number(stats?.review_count ?? 0);
  return json(
    {
      ok: true,
      updated: updatedExisting,
      review: {
        id: reviewId,
        itemType,
        itemId,
        rating,
        comment: commentCheck.value,
        moderationStatus: status,
        moderationNote: null,
        updatedAt: nowIso,
        author: {
          id: auth.user.id,
          username: auth.user.username,
          displayName: auth.user.displayName,
          avatarUrl: auth.user.avatarUrl,
          role: auth.user.role,
        },
      },
      summary: {
        reviewCount: total,
        averageRating: total > 0 ? Number(stats?.avg_rating ?? 0) : 0,
      },
    },
    { status: updatedExisting ? 200 : 201 },
  );
}

export const onRequestPut: PagesFunction<Env> = upsertReview;
export const onRequestPost: PagesFunction<Env> = upsertReview;
