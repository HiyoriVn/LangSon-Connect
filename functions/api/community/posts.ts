import { getSessionAuth, logAudit, requireAuth } from '../../_lib/auth';
import {
  initialModerationStatus,
  isModeratorRole,
  parsePagination,
  POST_CATEGORIES,
  sanitizeText,
} from '../../_lib/community';
import type { PostCategory, SafeAuthor } from '../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../_lib/http';
import { attachMediaToTarget, getMediaByTargets } from '../../_lib/media';
import { consumeRateLimit } from '../../_lib/rateLimit';
import type { Env, UserRole } from '../../_lib/types';

interface PostRow {
  id: string;
  author_id: string;
  title: string;
  content: string;
  category: PostCategory;
  moderation_status: string;
  moderation_note: string | null;
  created_at: string;
  updated_at: string;
  author_username: string;
  author_display_name: string;
  author_avatar_url: string | null;
  author_role: UserRole;
  like_count: number;
  comment_count: number;
  liked_by_me: number;
}

function mapPost(row: PostRow) {
  const author: SafeAuthor = {
    id: row.author_id,
    username: row.author_username,
    displayName: row.author_display_name,
    avatarUrl: row.author_avatar_url,
    role: row.author_role,
  };
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    moderationStatus: row.moderation_status,
    moderationNote: row.moderation_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    author,
    likeCount: Number(row.like_count ?? 0),
    commentCount: Number(row.comment_count ?? 0),
    likedByMe: Boolean(row.liked_by_me),
  };
}

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const url = new URL(context.request.url);
  const { page, limit, offset } = parsePagination(url, 10, 30);
  const category = url.searchParams.get('category');
  const mineOnly = url.searchParams.get('mine') === '1';

  const auth = await getSessionAuth(db, context.request);
  const viewerId = auth?.user.id ?? '';
  const isMod = auth ? isModeratorRole(auth.user.role) : false;

  const conditions: string[] = [];
  const binds: unknown[] = [];

  if (mineOnly) {
    if (!auth) {
      return errorResponse(401, 'UNAUTHORIZED', 'Bạn cần đăng nhập để xem bài viết của mình.');
    }
    conditions.push('p.author_id = ?');
    binds.push(auth.user.id);
  } else if (auth && !isMod) {
    conditions.push("(p.moderation_status = 'approved' OR p.author_id = ?)");
    binds.push(auth.user.id);
  } else if (!auth) {
    conditions.push("p.moderation_status = 'approved'");
  } else {
    // Moderator/Admin sees approved + own pending/rejected in public feed (full queue is in /api/admin/moderation)
    conditions.push("(p.moderation_status = 'approved' OR p.author_id = ?)");
    binds.push(auth.user.id);
  }

  if (category && POST_CATEGORIES.includes(category as PostCategory)) {
    conditions.push('p.category = ?');
    binds.push(category);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRow = await db
    .prepare(`SELECT COUNT(*) AS total FROM community_posts p ${whereSql}`)
    .bind(...binds)
    .first<{ total: number }>();

  const rows = await db
    .prepare(
      `SELECT
         p.id, p.author_id, p.title, p.content, p.category,
         p.moderation_status, p.moderation_note, p.created_at, p.updated_at,
         u.username AS author_username,
         u.display_name AS author_display_name,
         u.avatar_url AS author_avatar_url,
         u.role AS author_role,
         (SELECT COUNT(*) FROM community_post_likes l WHERE l.post_id = p.id) AS like_count,
         (SELECT COUNT(*) FROM community_comments c WHERE c.post_id = p.id AND c.moderation_status = 'approved') AS comment_count,
         CASE WHEN ? != '' AND EXISTS (SELECT 1 FROM community_post_likes l WHERE l.post_id = p.id AND l.user_id = ?) THEN 1 ELSE 0 END AS liked_by_me
       FROM community_posts p
       INNER JOIN users u ON u.id = p.author_id
       ${whereSql}
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .bind(viewerId, viewerId, ...binds, limit, offset)
    .all<PostRow>();

  const total = Number(countRow?.total ?? 0);
  const postRows = rows.results ?? [];
  const mediaMap = await getMediaByTargets(
    db,
    'post',
    postRows.map(r => r.id),
    viewerId,
    isMod,
  );
  return json({
    ok: true,
    posts: postRows.map(row => ({
      ...mapPost(row),
      media: mediaMap.get(row.id) ?? [],
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
};

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const rate = await consumeRateLimit(db, `post:create:${auth.user.id}`, 10, 15 * 60, 10 * 60);
  if (!rate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Bạn đăng bài quá nhanh. Vui lòng chờ vài phút rồi thử lại.',
      { retryAfter: rate.retryAfter },
      { 'Retry-After': String(rate.retryAfter) },
    );
  }

  const parsed = await parseJsonBody<{
    title?: unknown;
    content?: unknown;
    category?: unknown;
    mediaIds?: unknown;
  }>(context.request, 32 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const titleCheck = sanitizeText(body.title, 5, 140, 'Tiêu đề bài viết');
  if (titleCheck.error || !titleCheck.value) {
    return errorResponse(400, 'INVALID_TITLE', titleCheck.error ?? 'Tiêu đề không hợp lệ.');
  }

  const contentCheck = sanitizeText(body.content, 10, 3000, 'Nội dung bài viết');
  if (contentCheck.error || !contentCheck.value) {
    return errorResponse(400, 'INVALID_CONTENT', contentCheck.error ?? 'Nội dung không hợp lệ.');
  }

  const rawCategory = typeof body.category === 'string' ? body.category.trim() : 'chia-se';
  if (!POST_CATEGORIES.includes(rawCategory as PostCategory)) {
    return errorResponse(400, 'INVALID_CATEGORY', 'Chuyên mục bài viết không hợp lệ.');
  }

  const id = crypto.randomUUID();
  const status = initialModerationStatus(auth.user.role);
  const nowIso = new Date().toISOString();

  await db
    .prepare(
      `INSERT INTO community_posts
       (id, author_id, title, content, category, moderation_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(id, auth.user.id, titleCheck.value, contentCheck.value, rawCategory, status, nowIso, nowIso)
    .run();

  if (Array.isArray(body.mediaIds) && body.mediaIds.length > 0) {
    const ids = body.mediaIds.filter((x): x is string => typeof x === 'string');
    const attached = await attachMediaToTarget(db, auth.user.id, ids, 'post', id, status);
    if (!attached.ok) {
      await db.prepare('DELETE FROM community_posts WHERE id = ?').bind(id).run();
      return errorResponse(400, 'INVALID_MEDIA_ATTACHMENT', attached.error ?? 'Không thể đính kèm media.');
    }
  }

  const attachedMedia = (await getMediaByTargets(db, 'post', [id], auth.user.id, false)).get(id) ?? [];
  await logAudit(db, auth.user.id, 'community.post_create', 'post', id, {
    status,
    category: rawCategory,
    mediaCount: attachedMedia.length,
  });

  return json(
    {
      ok: true,
      post: {
        id,
        title: titleCheck.value,
        content: contentCheck.value,
        category: rawCategory,
        moderationStatus: status,
        moderationNote: null,
        createdAt: nowIso,
        updatedAt: nowIso,
        author: {
          id: auth.user.id,
          username: auth.user.username,
          displayName: auth.user.displayName,
          avatarUrl: auth.user.avatarUrl,
          role: auth.user.role,
        },
        likeCount: 0,
        commentCount: 0,
        likedByMe: false,
        media: attachedMedia,
      },
    },
    { status: 201 },
  );
};
